#pragma once

#include "WatermarkAssets.hpp"
#include "WatermarkVector.hpp"

#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cctype>
#include <cstdio>
#include <cstring>
#include <string>
#include <vector>

// Pixel-space watermark used by the CLI and by anything else that writes a finished PNG
// without a browser. The web UI mirrors this layout in app.js; keep both in sync.
//
// Rendering notes (why this is not just "draw text with a shadow"):
//  * Glyphs are always sampled from the 32 px master face with an area filter. Scaling the
//    12 px face up to 13 px produced uneven stems; filtering 32 px down is smooth at every
//    size and is what a mipmap would do.
//  * Each run is rasterised into an alpha mask, blurred, and composited once. The previous
//    12-tap halo stamped every glyph a dozen times, so overlapping taps stacked alpha and
//    the halo came out lumpy and denser in the middle.
//  * Ink polarity is decided per glyph from a *blurred* luma field, then short runs are
//    absorbed into their neighbour. Raw per-glyph sampling flipped white/black mid-word on
//    50 % grey and on busy photos, which read as noise rather than as a watermark.
namespace ofc::sdxl::watermark {

struct Spec {
    enum class Style : uint8_t { Shadow, Invert, Frame };

    uint32_t width = 0;   // 0 => taken from the image
    uint32_t height = 0;  // 0 => taken from the image
    uint32_t steps = 0;
    uint64_t seed = 0;
    std::string model;    // checkpoint name, already stemmed
    Style style = Style::Shadow;
};

namespace detail {

constexpr int kCharFirst = 32;
constexpr int kCharLast = 126;
constexpr int kCharCount = kCharLast - kCharFirst + 1;
constexpr size_t kFaceCount = sizeof(assets::kFaces) / sizeof(assets::kFaces[0]);

// Master face = the largest one. Everything is downsampled from it.
inline const assets::Face& masterFace() { return assets::kFaces[kFaceCount - 1]; }

inline size_t masterOffset() {
    static const size_t v = [] {
        size_t o = 0;
        for (size_t i = 0; i + 1 < kFaceCount; i++)
            o += (size_t)kCharCount * assets::kFaces[i].cellW * assets::kFaces[i].cellH;
        return o;
    }();
    return v;
}

inline std::vector<uint8_t> unhex(const char* s) {
    std::vector<uint8_t> out;
    auto nib = [](char c) -> int {
        if (c >= '0' && c <= '9') return c - '0';
        if (c >= 'a' && c <= 'f') return c - 'a' + 10;
        if (c >= 'A' && c <= 'F') return c - 'A' + 10;
        return -1;
    };
    int hi = -1;
    for (; *s; ++s) {
        int v = nib(*s);
        if (v < 0) continue;
        if (hi < 0) hi = v;
        else {
            out.push_back((uint8_t)((hi << 4) | v));
            hi = -1;
        }
    }
    return out;
}

inline const std::vector<uint8_t>& fontBits() {
    static const std::vector<uint8_t> v = unhex(assets::kFontBits);
    return v;
}

inline int glyphCode(unsigned char c) { return c >= kCharFirst && c <= kCharLast ? c : '?'; }

// ---------------------------------------------------------------- geometry / metrics

// Metrics of the master face scaled to `px`. Ratios measured from the embedded bitmaps
// (32 px face: cell 26x45, cap rows 4..27, baseline row 28).
struct Metrics {
    int cw = 0;   // cell width
    int ch = 0;   // cell height
    int adv = 0;  // advance
};

constexpr double kCapTopRatio = 4.0 / 45.0;     // cap top inside the cell
constexpr double kBaselineRatio = 28.0 / 45.0;  // baseline inside the cell
constexpr double kCapHeightRatio = 24.0 / 45.0;

inline Metrics metricsFor(int px) {
    const assets::Face& f = masterFace();
    const double s = (double)px / f.size;
    Metrics m;
    m.cw = std::max(1, (int)std::lround(f.cellW * s));
    m.ch = std::max(1, (int)std::lround(f.cellH * s));
    m.adv = std::max(1, (int)std::lround(f.advance * s));
    return m;
}

inline int lineWidth(int glyphs, const Metrics& m) { return glyphs <= 0 ? 0 : (glyphs - 1) * m.adv + m.cw; }

// ---------------------------------------------------------------- masks

struct Mask {
    int x = 0, y = 0, w = 1, h = 1;
    std::vector<float> a;

    float* row(int yy) { return &a[(size_t)yy * w]; }
    const float* row(int yy) const { return &a[(size_t)yy * w]; }
};

inline Mask makeMask(int x, int y, int w, int h) {
    Mask m;
    m.x = x;
    m.y = y;
    m.w = std::max(1, w);
    m.h = std::max(1, h);
    m.a.assign((size_t)m.w * m.h, 0.0f);
    return m;
}

inline uint8_t byte(double v) { return (uint8_t)std::max(0.0, std::min(255.0, std::round(v))); }

inline void blend(std::vector<uint8_t>& rgb, uint32_t w, uint32_t h, int x, int y, uint8_t r, uint8_t g, uint8_t b,
                  double a) {
    if (a <= 0 || x < 0 || y < 0 || (uint32_t)x >= w || (uint32_t)y >= h) return;
    uint8_t* p = &rgb[((size_t)y * w + (uint32_t)x) * 3];
    p[0] = byte(p[0] * (1 - a) + r * a);
    p[1] = byte(p[1] * (1 - a) + g * a);
    p[2] = byte(p[2] * (1 - a) + b * a);
}

inline void fillRect(std::vector<uint8_t>& rgb, uint32_t w, uint32_t h, int x, int y, int rw, int rh, uint8_t r,
                     uint8_t g, uint8_t b, double a = 1.0) {
    for (int yy = std::max(0, y); yy < std::min<int>((int)h, y + rh); yy++)
        for (int xx = std::max(0, x); xx < std::min<int>((int)w, x + rw); xx++)
            blend(rgb, w, h, xx, yy, r, g, b, a);
}

// Bilinear read of an 8-bit alpha glyph, with the sample grid centred on pixel centres.
inline double bilinearAt(const uint8_t* g, int cw, int ch, double u, double v) {
    const double x = u - 0.5, y = v - 0.5;
    const int x0 = (int)std::floor(x), y0 = (int)std::floor(y);
    const double fx = x - x0, fy = y - y0;
    auto at = [&](int xx, int yy) -> double {
        if (xx < 0 || yy < 0 || xx >= cw || yy >= ch) return 0.0;
        return (double)g[(size_t)yy * cw + xx];
    };
    return at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy +
           at(x0 + 1, y0 + 1) * fx * fy;
}

// Area filter: average the source over the destination pixel footprint. This is what keeps
// 13 px text from looking like a 12 px bitmap was stretched.
inline double coverageAt(const uint8_t* g, int cw, int ch, double u0, double v0, double u1, double v1) {
    int nx = (int)std::ceil(u1 - u0), ny = (int)std::ceil(v1 - v0);
    nx = std::max(1, std::min(nx, 4));
    ny = std::max(1, std::min(ny, 4));
    double sum = 0;
    for (int j = 0; j < ny; j++) {
        const double v = v0 + (j + 0.5) * (v1 - v0) / ny;
        for (int i = 0; i < nx; i++) {
            const double u = u0 + (i + 0.5) * (u1 - u0) / nx;
            sum += bilinearAt(g, cw, ch, u, v);
        }
    }
    return sum / (nx * ny) / 255.0;
}

inline void stampGlyph(Mask& m, int gx, int gy, const Metrics& met, unsigned char ch) {
    const assets::Face& f = masterFace();
    const std::vector<uint8_t>& bits = fontBits();
    const size_t glyphBytes = (size_t)f.cellW * f.cellH;
    const size_t base = masterOffset() + (size_t)(glyphCode(ch) - kCharFirst) * glyphBytes;
    if (base + glyphBytes > bits.size()) return;
    const uint8_t* g = bits.data() + base;
    for (int y = 0; y < met.ch; y++) {
        const int my = gy + y - m.y;
        if (my < 0 || my >= m.h) continue;
        const double v0 = (double)y * f.cellH / met.ch, v1 = (double)(y + 1) * f.cellH / met.ch;
        for (int x = 0; x < met.cw; x++) {
            const int mx = gx + x - m.x;
            if (mx < 0 || mx >= m.w) continue;
            const double u0 = (double)x * f.cellW / met.cw, u1 = (double)(x + 1) * f.cellW / met.cw;
            const double c = coverageAt(g, f.cellW, f.cellH, u0, v0, u1, v1);
            if (c <= 0.002) continue;
            float& dst = m.a[(size_t)my * m.w + mx];
            dst = (float)std::min(1.0, dst + c);
        }
    }
}

inline void boxBlurPass(std::vector<float>& a, int w, int h, int r, bool horizontal) {
    if (r <= 0) return;
    std::vector<float> out(a.size(), 0.0f);
    const int n = horizontal ? w : h;
    const int lines = horizontal ? h : w;
    for (int l = 0; l < lines; l++) {
        auto idx = [&](int t) -> size_t {
            return horizontal ? (size_t)l * w + (size_t)t : (size_t)t * w + (size_t)l;
        };
        double sum = 0;
        int cnt = 0;
        for (int t = 0; t <= r && t < n; t++) {
            sum += a[idx(t)];
            cnt++;
        }
        for (int t = 0; t < n; t++) {
            out[idx(t)] = (float)(sum / std::max(1, cnt));
            const int add = t + r + 1, rem = t - r;
            if (add < n) {
                sum += a[idx(add)];
                cnt++;
            }
            if (rem >= 0) {
                sum -= a[idx(rem)];
                cnt--;
            }
        }
    }
    a.swap(out);
}

// Three box passes approximate a gaussian closely enough for a shadow.
inline void blurMask(Mask& m, int r) {
    if (r <= 0) return;
    for (int i = 0; i < 3; i++) {
        boxBlurPass(m.a, m.w, m.h, r, true);
        boxBlurPass(m.a, m.w, m.h, r, false);
    }
}

inline void compositeMask(const Mask& m, std::vector<uint8_t>& rgb, uint32_t W, uint32_t H, uint8_t r, uint8_t g,
                          uint8_t b, double alpha) {
    if (alpha <= 0) return;
    for (int y = 0; y < m.h; y++) {
        const int iy = m.y + y;
        if (iy < 0 || (uint32_t)iy >= H) continue;
        const float* src = m.row(y);
        for (int x = 0; x < m.w; x++) {
            const float v = src[x];
            if (v <= 0.002f) continue;
            const int ix = m.x + x;
            if (ix < 0 || (uint32_t)ix >= W) continue;
            blend(rgb, W, H, ix, iy, r, g, b, (double)v * alpha);
        }
    }
}

// ---------------------------------------------------------------- luma field

// Box-blurred luminance over the watermark block. Blurring first is what stops a noisy
// photo, or a hard light/dark edge, from flipping polarity glyph by glyph.
struct LumaField {
    int x = 0, y = 0, w = 1, h = 1;
    std::vector<float> v;

    float at(int px, int py) const {
        int lx = px - x, ly = py - y;
        lx = lx < 0 ? 0 : (lx >= w ? w - 1 : lx);
        ly = ly < 0 ? 0 : (ly >= h ? h - 1 : ly);
        return v[(size_t)ly * w + lx];
    }
};

inline LumaField buildLuma(const std::vector<uint8_t>& rgb, uint32_t W, uint32_t H, int x, int y, int w, int h,
                           int radius) {
    LumaField f;
    f.x = x;
    f.y = y;
    f.w = std::max(1, w);
    f.h = std::max(1, h);
    f.v.assign((size_t)f.w * f.h, 0.5f);
    for (int yy = 0; yy < f.h; yy++) {
        const int iy = y + yy;
        if (iy < 0 || (uint32_t)iy >= H) continue;
        for (int xx = 0; xx < f.w; xx++) {
            const int ix = x + xx;
            if (ix < 0 || (uint32_t)ix >= W) continue;
            const uint8_t* p = &rgb[((size_t)iy * W + (uint32_t)ix) * 3];
            f.v[(size_t)yy * f.w + xx] = (float)((0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2]) / 255.0);
        }
    }
    for (int i = 0; i < 3; i++) {
        boxBlurPass(f.v, f.w, f.h, radius, true);
        boxBlurPass(f.v, f.w, f.h, radius, false);
    }
    return f;
}

// ---------------------------------------------------------------- text model

enum class Ink : uint8_t { Primary, Accent, Muted };

struct Glyph {
    unsigned char ch;
    Ink ink;
};

struct Pen {
    uint8_t r, g, b;
    double a;
};

inline Pen penFor(Ink ink, bool onDark) {
    switch (ink) {
        case Ink::Accent: return onDark ? Pen{168, 200, 216, 1.0} : Pen{61, 98, 117, 1.0};
        // The "seed" label sits a step back so the number carries the accent.
        case Ink::Muted: return onDark ? Pen{168, 200, 216, 0.70} : Pen{61, 98, 117, 0.70};
        default: return onDark ? Pen{253, 253, 253, 1.0} : Pen{11, 11, 12, 1.0};
    }
}

inline std::vector<Glyph> makeLine(const std::string& s, Ink base) {
    std::vector<Glyph> v;
    v.reserve(s.size());
    for (char c : s) v.push_back({(unsigned char)c, base});
    return v;
}

inline void fitGlyphs(std::vector<Glyph>& g, const Metrics& met, int maxW) {
    if (lineWidth((int)g.size(), met) <= maxW) return;
    while (g.size() > 12 && lineWidth((int)g.size(), met) > maxW) g.pop_back();
    if (!g.empty()) g.back().ch = '.';
}

struct Run {
    int i0, i1;
    bool onDark;
    Ink ink;
};

// Split a line into contiguous runs of one polarity + one ink. A short run is a jitter
// artefact, not a design decision, so it is absorbed by its neighbour.
inline std::vector<Run> buildRuns(const std::vector<Glyph>& g, const std::vector<float>& luma, int minRun) {
    std::vector<Run> runs;
    const int n = (int)g.size();
    if (!n) return runs;
    float lo = 1.0f, hi = 0.0f, sum = 0.0f;
    for (float l : luma) {
        lo = std::min(lo, l);
        hi = std::max(hi, l);
        sum += l;
    }
    const float mean = sum / n;
    // Nearly uniform background: one decision for the whole line, no per-glyph flicker.
    const bool snap = (hi - lo) < 0.24f;
    std::vector<bool> dark((size_t)n);
    for (int i = 0; i < n; i++) dark[(size_t)i] = snap ? (mean < 0.5f) : (luma[(size_t)i] < 0.5f);

    for (int i = 0; i < n; i++) {
        if (!runs.empty() && runs.back().onDark == dark[(size_t)i] && runs.back().ink == g[(size_t)i].ink)
            runs.back().i1 = i + 1;
        else
            runs.push_back({i, i + 1, dark[(size_t)i], g[(size_t)i].ink});
    }
    for (size_t k = 1; k < runs.size();) {
        if (runs[k].i1 - runs[k].i0 < minRun && runs[k].ink == runs[k - 1].ink) {
            runs[k - 1].i1 = runs[k].i1;
            runs.erase(runs.begin() + (std::ptrdiff_t)k);
        } else {
            k++;
        }
    }
    if (runs.size() > 1 && runs[0].i1 - runs[0].i0 < minRun && runs[0].ink == runs[1].ink) {
        runs[1].i0 = 0;
        runs.erase(runs.begin());
    }
    return runs;
}

// ---------------------------------------------------------------- draw primitives

// Draw one run: blurred shadow layers first, ink last. `k` is the mid-tone factor
// (0 on pure black/white, 1 at 50 % grey) and drives how much shadow is spent.
inline void drawRun(const std::vector<Glyph>& g, const Run& run, int x, int y, int px, const Metrics& met, bool onDark,
                    double k, bool shadows, std::vector<uint8_t>& rgb, uint32_t W, uint32_t H) {
    const int count = run.i1 - run.i0;
    if (count <= 0) return;
    const int rAmb = std::max(3, (int)std::lround(px * 0.75));
    const int rTight = std::max(1, (int)std::lround(px * 0.16));
    const int dyAmb = std::max(1, (int)std::lround(px * 0.12));
    const int pad = rAmb + dyAmb + 2;
    const int gx = x + run.i0 * met.adv;

    Mask m = makeMask(gx - pad, y - pad, lineWidth(count, met) + pad * 2, met.ch + pad * 2);
    for (int i = 0; i < count; i++) stampGlyph(m, gx + i * met.adv, y, met, g[(size_t)(run.i0 + i)].ch);

    const Pen ink = penFor(run.ink, onDark);
    // Separation comes from the opposite of the ink: black under white, light under dark.
    const Pen sh = onDark ? Pen{0, 0, 0, 1.0} : Pen{250, 250, 248, 1.0};

    if (shadows) {
        Mask amb = m;
        blurMask(amb, rAmb);
        amb.y += dyAmb;
        compositeMask(amb, rgb, W, H, sh.r, sh.g, sh.b, 0.12 + 0.46 * k);
        Mask tight = m;
        blurMask(tight, rTight);
        compositeMask(tight, rgb, W, H, sh.r, sh.g, sh.b, 0.16 + 0.40 * k);
    } else {
        // "invert" is meant to be flat, but a hairline keeps the edge readable where the
        // background happens to sit close to the ink's own luminance.
        Mask key = m;
        blurMask(key, 1);
        compositeMask(key, rgb, W, H, sh.r, sh.g, sh.b, 0.20);
    }
    compositeMask(m, rgb, W, H, ink.r, ink.g, ink.b, ink.a);
}

inline void drawLine(const std::vector<Glyph>& g, int x, int y, int px, const Metrics& met, const LumaField& lf,
                     bool shadows, std::vector<uint8_t>& rgb, uint32_t W, uint32_t H) {
    if (g.empty()) return;
    std::vector<float> luma(g.size());
    for (size_t i = 0; i < g.size(); i++)
        luma[i] = lf.at(x + (int)i * met.adv + met.cw / 2, y + met.ch / 2);
    for (const Run& r : buildRuns(g, luma, 3)) {
        double sum = 0;
        for (int i = r.i0; i < r.i1; i++) sum += luma[(size_t)i];
        const double mean = sum / std::max(1, r.i1 - r.i0);
        double k = 1.0 - std::fabs(2.0 * mean - 1.0);
        k = std::pow(std::max(0.0, std::min(1.0, k)), 0.85);
        drawRun(g, r, x, y, px, met, r.onDark, k, shadows, rgb, W, H);
    }
}

// Fixed-palette line, used on the camera strip where the bar guarantees a light ground.
inline void drawLineFixed(const std::vector<Glyph>& g, int x, int y, int px, const Metrics& met,
                          std::vector<uint8_t>& rgb, uint32_t W, uint32_t H) {
    (void)px;
    for (const Glyph& gl : g) {
        const int pad = 2;
        Mask m = makeMask(x - pad, y - pad, met.cw + pad * 2, met.ch + pad * 2);
        stampGlyph(m, x, y, met, gl.ch);
        const Pen p = penFor(gl.ink, false);
        compositeMask(m, rgb, W, H, p.r, p.g, p.b, p.a);
        x += met.adv;
    }
}

// ---------------------------------------------------------------- vector mark

// The wordmark is filled from the SVG outline paths in WatermarkVector.hpp, so it is
// resolution independent: no baked RGBA sheet, sharp at 20 px and at 2000 px alike.
constexpr uint8_t kBrandR = 172, kBrandG = 22, kBrandB = 44;

inline int markWidth(int markH) { return std::max(1, (int)std::ceil(vec::kViewW * markH / vec::kViewH)); }

inline void fillMark(std::vector<uint8_t>& rgb, uint32_t W, uint32_t H, int x, int y, int markH, uint8_t ir,
                     uint8_t ig, uint8_t ib) {
    if (markH <= 0) return;
    const vec::Mark& mk = vec::mark();
    const double s = (double)markH / vec::kViewH;
    const int gw = markWidth(markH);
    std::vector<float> cov((size_t)gw * (size_t)markH);
    const std::vector<vec::Contour>* groups[2] = {&mk.ink, &mk.brand};
    const uint8_t cols[2][3] = {{ir, ig, ib}, {kBrandR, kBrandG, kBrandB}};
    for (int gi = 0; gi < 2; gi++) {
        vec::rasterize(&groups[gi], 1, x, y, s, x, y, gw, markH, cov.data());
        for (int r = 0; r < markH; r++) {
            const float* row = &cov[(size_t)r * gw];
            for (int c = 0; c < gw; c++) {
                const float a = row[c];
                if (a <= 0.004f) continue;
                blend(rgb, W, H, x + c, y + r, cols[gi][0], cols[gi][1], cols[gi][2], std::min(1.0f, a));
            }
        }
    }
}

// One coverage mask for both colour groups: the shadow of the mark is its silhouette, and
// splitting it per letter would make the blur show through the counters.
inline Mask markMask(int x, int y, int markH, int pad) {
    const vec::Mark& mk = vec::mark();
    const double s = (double)markH / vec::kViewH;
    const int gw = markWidth(markH);
    Mask m = makeMask(x - pad, y - pad, gw + pad * 2, markH + pad * 2);
    std::vector<float> cov((size_t)gw * (size_t)markH);
    const std::vector<vec::Contour>* groups[2] = {&mk.ink, &mk.brand};
    vec::rasterize(groups, 2, x, y, s, x, y, gw, markH, cov.data());
    for (int r = 0; r < markH; r++) {
        for (int c = 0; c < gw; c++) {
            const float a = cov[(size_t)r * gw + c];
            if (a > 0.004f) m.a[(size_t)(r + pad) * m.w + (size_t)(c + pad)] = std::min(1.0f, a);
        }
    }
    return m;
}

inline void drawMark(std::vector<uint8_t>& rgb, uint32_t W, uint32_t H, int x, int y, int markH, uint8_t ir, uint8_t ig,
                     uint8_t ib, bool onDark, double k, bool shadows) {
    if (markH <= 0) return;
    if (shadows) {
        const int rAmb = std::max(3, (int)std::lround(markH * 0.30));
        const int rTight = std::max(1, (int)std::lround(markH * 0.06));
        const int pad = rAmb + 3;
        Mask m = markMask(x, y, markH, pad);
        const Pen sh = onDark ? Pen{0, 0, 0, 1.0} : Pen{250, 250, 248, 1.0};
        Mask amb = m;
        blurMask(amb, rAmb);
        amb.y += std::max(1, (int)std::lround(markH * 0.06));
        compositeMask(amb, rgb, W, H, sh.r, sh.g, sh.b, 0.10 + 0.34 * k);
        Mask tight = m;
        blurMask(tight, rTight);
        compositeMask(tight, rgb, W, H, sh.r, sh.g, sh.b, 0.12 + 0.30 * k);
    }
    fillMark(rgb, W, H, x, y, markH, ir, ig, ib);
}

// ---------------------------------------------------------------- layout

inline std::string cleanModel(std::string s) {
    size_t slash = s.find_last_of("/\\");
    if (slash != std::string::npos) s = s.substr(slash + 1);
    static const char* exts[] = {".safetensors", ".ckpt", ".gguf", ".bin", ".pt", ".pth", ".sft"};
    for (const char* e : exts) {
        size_t n = std::strlen(e);
        if (s.size() > n) {
            bool hit = true;
            for (size_t i = 0; i < n; i++)
                if (std::tolower((unsigned char)s[s.size() - n + i]) != e[i]) {
                    hit = false;
                    break;
                }
            if (hit) {
                s.resize(s.size() - n);
                break;
            }
        }
    }
    for (char& c : s) {
        if ((unsigned char)c < 32 || (unsigned char)c > 126) c = '?';
        else if (c == ' ' || c == '\t') c = '_';
    }
    return s;
}

inline void drawCorner(std::vector<uint8_t>& rgb, uint32_t w, uint32_t h, const std::vector<Glyph>& l1,
                       const std::vector<Glyph>& l2, bool shadows) {
    const uint32_t base = std::min(w, h);
    const int pad = std::max(4, (int)std::lround(base * 0.018));
    const int maxW = std::max(8, (int)w - pad * 2);

    int px = std::min(32, std::max(8, (int)std::lround(base / 58.0)));
    Metrics met = metricsFor(px);
    while (px > 7 && std::max(lineWidth((int)l1.size(), met), lineWidth((int)l2.size(), met)) > maxW) {
        px--;
        met = metricsFor(px);
    }
    std::vector<Glyph> a = l1, b = l2;
    fitGlyphs(a, met, maxW);
    fitGlyphs(b, met, maxW);

    const int lh = std::max(6, (int)std::lround(px * 1.42));
    int logoH = std::max(8, (int)std::lround(px * 1.45));
    int logoW = markWidth(logoH);
    if (logoW > maxW) {
        logoW = maxW;
        logoH = std::max(8, (int)std::lround(logoW * vec::kViewH / vec::kViewW));
    }
    const int gap = std::max(2, (int)std::lround(px * 0.52));

    const int blockW = std::max({lineWidth((int)a.size(), met), lineWidth((int)b.size(), met), logoW});
    const int blockH = logoH + gap + lh + met.ch;
    const int x = pad;
    const int y = std::max(0, (int)h - pad - blockH);
    const int textY = y + logoH + gap;

    const int blurR = std::max(2, (int)std::lround(px * 0.85));
    const LumaField lf = buildLuma(rgb, w, h, x - blurR, y - blurR, blockW + blurR * 2, blockH + blurR * 2, blurR);

    // Text first: the glyph sampler must see the untouched image, and the logo never
    // overlaps the rows, so the order only matters for the shadow overlap.
    drawLine(a, x, textY, px, met, lf, shadows, rgb, w, h);
    drawLine(b, x, textY + lh, px, met, lf, shadows, rgb, w, h);

    double luma = 0;
    for (int i = 0; i < 5; i++) luma += lf.at(x + logoW * (i + 1) / 6, y + logoH / 2);
    luma /= 5.0;
    const bool onDark = luma < 0.5;
    double k = 1.0 - std::fabs(2.0 * luma - 1.0);
    k = std::pow(std::max(0.0, std::min(1.0, k)), 0.85);
    const Pen ink = penFor(Ink::Primary, onDark);
    drawMark(rgb, w, h, x, y, logoH, ink.r, ink.g, ink.b, onDark, k, shadows);
}

// The camera-strip badge, drawn from the supplied SVG's own geometry. Coordinates are the
// SVG's 260.86 x 66.19 space, scaled by logoH. No baked bitmap, so it stays crisp at any
// output size and the strip does not carry a fixed-resolution asset.
inline void drawFrame(std::vector<uint8_t>& rgb, uint32_t w, uint32_t h, const std::vector<Glyph>& l1,
                      const std::vector<Glyph>& l2) {
    // Camera-style bottom strip: the wordmark sits on the left like a camera maker's
    // nameplate, parameters are right-aligned. Fixed light bar, not an inset border.
    int band = std::max(18, (int)std::lround(h * 0.055));
    band = std::min(band, std::max(18, (int)h / 3));
    const int top = (int)h - band;
    const int pad = std::max(10, (int)std::lround(band * 0.32));
    const uint8_t ir = 27, ig = 27, ib = 28;
    const uint8_t ar = 61, ag = 98, ab = 117;

    fillRect(rgb, w, h, 0, top, (int)w, band, 247, 247, 244);
    // Hairline: one accent pixel reads as a printed rule, not as a border.
    fillRect(rgb, w, h, 0, top, (int)w, 1, ar, ag, ab, 0.55);

    int logoH = std::max(11, (int)std::lround(band * 0.54));
    int logoW = markWidth(logoH);
    const int maxLogoW = std::max(12, (int)(w * 0.46));
    if (logoW > maxLogoW) {
        logoW = maxLogoW;
        logoH = std::max(10, (int)std::lround(logoW * vec::kViewH / vec::kViewW));
    }
    const int logoY = top + (band - logoH) / 2;
    const int logoX = pad;
    fillMark(rgb, w, h, logoX, logoY, logoH, ir, ig, ib);

    int px = std::max(8, (int)std::lround(band * 0.26));
    Metrics met = metricsFor(px);
    const int right = (int)w - pad;
    int cursor = logoX + logoW + pad;
    int textMax = right - cursor - std::max(6, (int)std::lround(px * 0.4));
    while (px > 7 && std::max(lineWidth((int)l1.size(), met), lineWidth((int)l2.size(), met)) > textMax) {
        px--;
        met = metricsFor(px);
        textMax = right - cursor - std::max(6, (int)std::lround(px * 0.4));
    }
    std::vector<Glyph> a = l1, b = l2;
    fitGlyphs(a, met, textMax);
    fitGlyphs(b, met, textMax);

    const int lh = std::max(6, (int)std::lround(px * 1.34));
    // Centre on the cap band, not on the cell box: the cell carries ascent and descent
    // padding that would otherwise push the text below the optical middle of the bar.
    const int capTop = (int)std::lround(met.ch * kCapTopRatio);
    const int baseline = (int)std::lround(met.ch * kBaselineRatio);
    const int visualH = lh + baseline - capTop;
    int textY = top + (band - visualH) / 2 - capTop;
    textY = std::max(top, textY);

    drawLineFixed(a, right - lineWidth((int)a.size(), met), textY, px, met, rgb, w, h);
    drawLineFixed(b, right - lineWidth((int)b.size(), met), textY + lh, px, met, rgb, w, h);
}

}  // namespace detail

inline void apply(std::vector<uint8_t>& rgb, uint32_t w, uint32_t h, const Spec& in) {
    if (!w || !h || rgb.size() < (size_t)3 * w * h) return;
    Spec s = in;
    if (!s.width) s.width = w;
    if (!s.height) s.height = h;
    s.model = detail::cleanModel(s.model);

    std::string line1 = std::to_string(s.steps) + "_" + std::to_string(s.width) + "x" + std::to_string(s.height);
    // No checkpoint name is available when decoding a legacy latent; leave the segment out
    // instead of inventing one (especially not the VAE name).
    if (!s.model.empty()) line1 += "_" + s.model;

    std::vector<detail::Glyph> l1 = detail::makeLine(line1, detail::Ink::Primary);
    // Two inks on the seed row: the label recedes, the number carries the accent.
    std::vector<detail::Glyph> l2 = detail::makeLine("seed ", detail::Ink::Muted);
    const std::string seed = std::to_string(s.seed);
    auto seedGlyphs = detail::makeLine(seed, detail::Ink::Accent);
    l2.insert(l2.end(), seedGlyphs.begin(), seedGlyphs.end());

    if (s.style == Spec::Style::Frame)
        detail::drawFrame(rgb, w, h, l1, l2);
    else
        detail::drawCorner(rgb, w, h, l1, l2, s.style == Spec::Style::Shadow);
}

}  // namespace ofc::sdxl::watermark
