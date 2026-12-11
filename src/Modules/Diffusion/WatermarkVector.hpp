#pragma once

// Vector wordmark: the INFERVK mark is filled from the SVG path data (ivk.svg, 707 x 119
// user units) rather than from a baked bitmap. Strokes stay crisp at every export size and
// no fixed-resolution logo asset has to ship with the source tree.
//
// Only the subset of SVG path syntax the mark uses is implemented (M m L l H h V v C c S s
// Q q T t A a Z z), with curves flattened to polygons once at startup and filled by a
// non-zero winding scanline rasteriser with 4x vertical supersampling.

#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <utility>
#include <vector>

namespace ofc::sdxl::watermark::vec {

struct Contour {
    std::vector<double> p;
};

inline constexpr double kViewW = 707.0;
inline constexpr double kViewH = 119.0;

// I N F E R traced in the source as filled outlines; the R carries cubics.
inline constexpr const char* kInkD[] = {
    "m0 118.5v-117.7h18.4v117.7z",
    "m58.3 30.5l-0.4 88h-17.6v-117.7h19.2l50.3 64.2 9.5 12.2 3.5 4.6v0.8h0.8v-81.8h17.6v117.7h-13.7l-16.7-21.4-10.1-12.7-5.5"
    "-7.1-5.4-6.6-11.6-14.8-11.3-14.3-4.7-5.8z",
    "m158.8 118.5v-117.7h82.2v16.8h-64.6v32.5h57.2v16h-57.2v52.4z",
    "m253.5 118.5v-117.7h82.2v16.8h-64.6v32.5h58.7v16h-58.7v36.4h64.6v16z",
    "m404.9 70c2.7 4.2 35.6 48.5 35.6 48.5h-22.3c0 0-23.2-31-34.8-46.5q-9-0.2-18-0.4c0 15.6 0 46.9 0 46.9h-17.2c0 0 "
    "0-42.5 0-63.7 11.8-0.1 42.8-0.2 46.6-0.2 3.4 0 7.3 0.2 10.6-0.8 1.3-0.4 2.4-1 3.6-1.7 3.9-2.3 6.5-5.3 8.2-9.5 "
    "0.9-2.4 1.2-4.8 1.2-7.3-0.2-7.8-4.5-13.9-11.9-16.5-5.1-1.8-10.8-1.4-16.1-1.4-3.9 0-32-0.2-42.2-0.2q0-8.2 0-16.4"
    "c10.9-0.1 21.7-0.1 32.6-0.1 16.3-0.1 34.5-1.7 46.7 11.3 4 4.3 6.7 9.4 8.1 15 2.4 9.8 1.3 19.7-4.2 28.3-1.7 2.7"
    "-3.9 5.4-6.4 7.4-4.3 3.4-10.1 6.1-15.5 7-1.5 0.3-3 0.3-4.6 0.3z",
};

// V K, the brand-red pair.
inline constexpr const char* kBrandD[] = {
    "m704.5 0.4l-48.9 56.3 50.5 62.2h-26.3l-50-61.4 49.3-57.1z",
    "m466.7 0h23.1l51.2 109.9-3 8.6h-16.9z",
    "m601.3 118.5v-118.5h20.8v118.5z",
    "m544.2 103.7l-11.3-24.2 35.2-79.5h22.7z",
    "m490.2 1.2l-9.5-0.6-13.6-0.2v-0.4h22.7z",
};

namespace detail {

inline bool isNumStart(char c) { return (c >= '0' && c <= '9') || c == '-' || c == '+' || c == '.'; }

inline bool isSep(char c) {
    return c == ' ' || c == ',' || c == '\t' || c == '\n' || c == '\r' || c == '\f' || c == '\v';
}

inline double pointSegDist(double px, double py, double ax, double ay, double bx, double by) {
    const double vx = bx - ax, vy = by - ay, wx = px - ax, wy = py - ay;
    const double len2 = vx * vx + vy * vy;
    double t = len2 > 1e-12 ? (wx * vx + wy * vy) / len2 : 0.0;
    t = t < 0 ? 0 : (t > 1 ? 1 : t);
    const double dx = wx - t * vx, dy = wy - t * vy;
    return std::sqrt(dx * dx + dy * dy);
}

// Flatness is judged by how far the controls sit off the chord, so long shallow curves get
// few points and tight corners get many.
inline void flattenCubic(double x0, double y0, double x1, double y1, double x2, double y2, double x3, double y3,
                         double tol, int depth, Contour& c) {
    const double d1 = pointSegDist(x1, y1, x0, y0, x3, y3);
    const double d2 = pointSegDist(x2, y2, x0, y0, x3, y3);
    if (depth >= 16 || (d1 <= tol && d2 <= tol)) {
        c.p.push_back(x3);
        c.p.push_back(y3);
        return;
    }
    const double x01 = (x0 + x1) * 0.5, y01 = (y0 + y1) * 0.5;
    const double x12 = (x1 + x2) * 0.5, y12 = (y1 + y2) * 0.5;
    const double x23 = (x2 + x3) * 0.5, y23 = (y2 + y3) * 0.5;
    const double xa = (x01 + x12) * 0.5, ya = (y01 + y12) * 0.5;
    const double xb = (x12 + x23) * 0.5, yb = (y12 + y23) * 0.5;
    const double xm = (xa + xb) * 0.5, ym = (ya + yb) * 0.5;
    flattenCubic(x0, y0, x01, y01, xa, ya, xm, ym, tol, depth + 1, c);
    flattenCubic(xm, ym, xb, yb, x23, y23, x3, y3, tol, depth + 1, c);
}

struct Builder {
    std::vector<Contour>& out;
    Contour* cur = nullptr;
    double cx = 0, cy = 0, sx = 0, sy = 0;

    void moveTo(double x, double y) {
        out.push_back(Contour{});
        cur = &out.back();
        cur->p.push_back(x);
        cur->p.push_back(y);
        cx = sx = x;
        cy = sy = y;
    }

    void lineTo(double x, double y) {
        if (!cur) moveTo(cx, cy);
        cur->p.push_back(x);
        cur->p.push_back(y);
        cx = x;
        cy = y;
    }

    void cubicTo(double x1, double y1, double x2, double y2, double x3, double y3, double tol) {
        if (!cur) moveTo(cx, cy);
        flattenCubic(cx, cy, x1, y1, x2, y2, x3, y3, tol, 0, *cur);
        cx = x3;
        cy = y3;
    }

    // A quadratic is a cubic with controls pulled two thirds of the way to the handle.
    void quadTo(double qx, double qy, double x, double y, double tol) {
        const double x1 = cx + 2.0 / 3.0 * (qx - cx), y1 = cy + 2.0 / 3.0 * (qy - cy);
        const double x2 = x + 2.0 / 3.0 * (qx - x), y2 = y + 2.0 / 3.0 * (qy - y);
        cubicTo(x1, y1, x2, y2, x, y, tol);
    }

    void close() {
        cur = nullptr;
        cx = sx;
        cy = sy;
    }
};

}  // namespace detail

inline void flattenPath(const char* d, std::vector<Contour>& out, double tol) {
    detail::Builder b{out};
    const char* p = d;
    char cmd = 0;
    double ax = 0, ay = 0;  // last control point, for the smooth variants
    char prev = 0;
    auto skip = [&]() {
        while (detail::isSep(*p)) p++;
    };
    auto num = [&](double& v) -> bool {
        skip();
        if (!detail::isNumStart(*p)) return false;
        char* e = nullptr;
        v = std::strtod(p, &e);
        if (e == p) return false;
        p = e;
        return true;
    };
    while (true) {
        skip();
        if (!*p) break;
        if (*p == ',' || *p == '+' || *p == '-' || *p == '.' || (*p >= '0' && *p <= '9')) {
            if (!cmd) {
                p++;
                continue;
            }
        } else {
            cmd = *p++;
        }
        const bool rel = cmd >= 'a' && cmd <= 'z';
        const char c = (char)(cmd | 0x20);
        switch (c) {
            case 'm': {
                double x, y;
                if (!num(x) || !num(y)) return;
                if (rel) {
                    x += b.cx;
                    y += b.cy;
                }
                b.moveTo(x, y);
                cmd = rel ? 'l' : 'L';
                prev = 'm';
                break;
            }
            case 'l': {
                double x, y;
                if (!num(x) || !num(y)) return;
                if (rel) {
                    x += b.cx;
                    y += b.cy;
                }
                b.lineTo(x, y);
                prev = 'l';
                break;
            }
            case 'h': {
                double x;
                if (!num(x)) return;
                if (rel) x += b.cx;
                b.lineTo(x, b.cy);
                prev = 'l';
                break;
            }
            case 'v': {
                double y;
                if (!num(y)) return;
                if (rel) y += b.cy;
                b.lineTo(b.cx, y);
                prev = 'l';
                break;
            }
            case 'c': {
                double x1, y1, x2, y2, x3, y3;
                if (!num(x1) || !num(y1) || !num(x2) || !num(y2) || !num(x3) || !num(y3)) return;
                if (rel) {
                    x1 += b.cx;
                    y1 += b.cy;
                    x2 += b.cx;
                    y2 += b.cy;
                    x3 += b.cx;
                    y3 += b.cy;
                }
                b.cubicTo(x1, y1, x2, y2, x3, y3, tol);
                ax = x2;
                ay = y2;
                prev = 'c';
                break;
            }
            case 's': {
                double x2, y2, x3, y3;
                if (!num(x2) || !num(y2) || !num(x3) || !num(y3)) return;
                double x1 = b.cx, y1 = b.cy;
                if (prev == 'c' || prev == 's') {
                    x1 = 2 * b.cx - ax;
                    y1 = 2 * b.cy - ay;
                }
                if (rel) {
                    x2 += b.cx;
                    y2 += b.cy;
                    x3 += b.cx;
                    y3 += b.cy;
                }
                b.cubicTo(x1, y1, x2, y2, x3, y3, tol);
                ax = x2;
                ay = y2;
                prev = 's';
                break;
            }
            case 'q': {
                double qx, qy, x, y;
                if (!num(qx) || !num(qy) || !num(x) || !num(y)) return;
                if (rel) {
                    qx += b.cx;
                    qy += b.cy;
                    x += b.cx;
                    y += b.cy;
                }
                b.quadTo(qx, qy, x, y, tol);
                ax = qx;
                ay = qy;
                prev = 'q';
                break;
            }
            case 't': {
                double x, y;
                if (!num(x) || !num(y)) return;
                double qx = b.cx, qy = b.cy;
                if (prev == 'q' || prev == 't') {
                    qx = 2 * b.cx - ax;
                    qy = 2 * b.cy - ay;
                }
                if (rel) {
                    x += b.cx;
                    y += b.cy;
                }
                b.quadTo(qx, qy, x, y, tol);
                ax = qx;
                ay = qy;
                prev = 't';
                break;
            }
            case 'a': {
                // Not used by the mark; approximated by its chord so the parser stays simple.
                double rx, ry, rot, laf, sf, x, y;
                if (!num(rx) || !num(ry) || !num(rot) || !num(laf) || !num(sf) || !num(x) || !num(y)) return;
                if (rel) {
                    x += b.cx;
                    y += b.cy;
                }
                b.lineTo(x, y);
                prev = 'l';
                break;
            }
            case 'z': {
                b.close();
                prev = 'z';
                cmd = 0;
                break;
            }
            default:
                p++;
                return;
        }
    }
}

struct Mark {
    std::vector<Contour> ink;
    std::vector<Contour> brand;
};

inline const Mark& mark() {
    static const Mark m = [] {
        Mark v;
        for (const char* d : kInkD) flattenPath(d, v.ink, 0.06);
        for (const char* d : kBrandD) flattenPath(d, v.brand, 0.06);
        return v;
    }();
    return m;
}

// ---------------------------------------------------------------- scanline fill

struct Edge {
    double x0, y0, x1, y1;
    int dir;
};

inline void buildEdges(const std::vector<Contour>& cs, double ox, double oy, double s, std::vector<Edge>& e) {
    for (const Contour& c : cs) {
        const size_t n = c.p.size() / 2;
        if (n < 2) continue;
        for (size_t i = 0; i < n; i++) {
            const size_t j = i + 1 < n ? i + 1 : 0;
            const double x0 = ox + c.p[i * 2] * s, y0 = oy + c.p[i * 2 + 1] * s;
            const double x1 = ox + c.p[j * 2] * s, y1 = oy + c.p[j * 2 + 1] * s;
            if (y0 == y1) continue;
            e.push_back({x0, y0, x1, y1, y1 > y0 ? 1 : -1});
        }
    }
}

// Non-zero winding, 4 sub-scanlines per pixel row, fractional horizontal spans. Coverage
// lands in `cov` whose row 0 / column 0 corresponds to image pixel (gx, gy).
inline void rasterize(const std::vector<Contour>* const* sets, int nsets, double ox, double oy, double s, int gx,
                      int gy, int gw, int gh, float* cov) {
    if (gw <= 0 || gh <= 0) return;
    std::memset(cov, 0, sizeof(float) * (size_t)gw * (size_t)gh);
    std::vector<Edge> edges;
    edges.reserve(4096);
    for (int k = 0; k < nsets; k++) buildEdges(*sets[k], ox, oy, s, edges);
    if (edges.size() < 2) return;

    constexpr int kSub = 4;
    std::vector<std::pair<double, int>> hit;
    hit.reserve(edges.size());
    for (int r = 0; r < gh; r++) {
        float* row = cov + (size_t)r * gw;
        for (int k = 0; k < kSub; k++) {
            const double sy = gy + r + (k + 0.5) / kSub;
            hit.clear();
            for (const Edge& e : edges) {
                const double lo = e.y0 < e.y1 ? e.y0 : e.y1;
                const double hi = e.y0 < e.y1 ? e.y1 : e.y0;
                if (sy < lo || sy >= hi) continue;
                const double t = (sy - e.y0) / (e.y1 - e.y0);
                hit.emplace_back(e.x0 + t * (e.x1 - e.x0), e.dir);
            }
            if (hit.size() < 2) continue;
            std::sort(hit.begin(), hit.end(), [](const std::pair<double, int>& a, const std::pair<double, int>& b) {
                return a.first < b.first;
            });
            int w = 0;
            for (size_t i = 0; i + 1 < hit.size(); i++) {
                w += hit[i].second;
                if (w == 0) continue;
                double xa = hit[i].first, xb = hit[i + 1].first;
                if (xb <= xa) continue;
                int i0 = (int)std::floor(xa), i1 = (int)std::ceil(xb);
                if (i0 < gx) i0 = gx;
                if (i1 > gx + gw) i1 = gx + gw;
                for (int px = i0; px < i1; px++) {
                    const double lo = xa > (double)px ? xa : (double)px;
                    const double hi = xb < (double)px + 1 ? xb : (double)px + 1;
                    if (hi > lo) row[px - gx] += (float)((hi - lo) / kSub);
                }
            }
        }
    }
}

}  // namespace ofc::sdxl::watermark::vec
