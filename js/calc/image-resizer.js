/*
 * Image resizer sizing maths for /image-resizer/. No DOM, no canvas: the page does the drawing.
 * Works in the browser as QTCalc.imageResizer and in Node via require(). Tested by tests/unit.
 */
(function (root) {
    'use strict';

    // Output size. mode 'percentage' scales the original by the slider value (whole %), any other mode uses the
    // typed width and height, falling back to the original for a missing or zero value.
    function targetSize(mode, original, percentageValue, widthValue, heightValue) {
        if (mode === 'percentage') {
            var p = parseInt(percentageValue) / 100;
            return { width: Math.round(original.width * p), height: Math.round(original.height * p) };
        }
        return {
            width: parseInt(widthValue) || original.width,
            height: parseInt(heightValue) || original.height
        };
    }

    // With the aspect ratio kept: the other side for a typed side, or null when the typed value is not a
    // positive number. changed is 'width' or 'height'.
    function linkedSide(changed, value, original) {
        var ratio = original.width / original.height;
        var n = parseInt(value);
        if (isNaN(n) || n <= 0) return null;
        return changed === 'width' ? Math.round(n / ratio) : Math.round(n * ratio);
    }

    // "1920,1080" -> { width: 1920, height: 1080 }, or null for no preset
    function parsePreset(value) {
        if (!value) return null;
        var parts = value.split(',').map(Number);
        return { width: parts[0], height: parts[1] };
    }

    function extensionFor(format) {
        if (format === 'image/jpeg') return 'jpg';
        if (format === 'image/webp') return 'webp';
        return 'png';
    }

    // "12.34 KB", or "1.50 MB" above 1 MB
    function fileSizeLabel(bytes) {
        var sizeMB = (bytes / 1024 / 1024).toFixed(2);
        var sizeKB = (bytes / 1024).toFixed(2);
        return sizeMB > 1 ? sizeMB + ' MB' : sizeKB + ' KB';
    }

    // Exam presets (12 Dec 2026): the part of the original to draw so it fills the target frame without stretching,
    // cut evenly from both sides (a portrait photo for a passport frame loses a little top and bottom).
    function coverCrop(srcW, srcH, dstW, dstH) {
        var src = srcW / srcH, dst = dstW / dstH;
        if (src > dst) {
            var sw = Math.round(srcH * dst);
            return { sx: Math.round((srcW - sw) / 2), sy: 0, sw: sw, sh: srcH };
        }
        var sh = Math.round(srcW / dst);
        return { sx: 0, sy: Math.round((srcH - sh) / 2), sw: srcW, sh: sh };
    }

    // The highest JPEG quality whose file fits inside [minBytes, maxBytes]. encode(q) resolves to a size in bytes and
    // grows with q. Halving the range eight times gets within about half a percent of quality.
    // status: 'ok', 'too-big' (even the lowest quality is over the limit: use smaller pixels) or
    // 'too-small' (even quality 1 is under the minimum: the picture is too plain or too small).
    function fitQuality(encode, minBytes, maxBytes) {
        var lo = 0.05, hi = 1;
        return Promise.resolve(encode(hi)).then(function (top) {
            if (top <= maxBytes) {
                return { quality: hi, bytes: top, status: top >= minBytes ? 'ok' : 'too-small' };
            }
            return Promise.resolve(encode(lo)).then(function (bottom) {
                if (bottom > maxBytes) return { quality: lo, bytes: bottom, status: 'too-big' };
                var best = { quality: lo, bytes: bottom };
                var step = function (i) {
                    if (i === 8) return { quality: best.quality, bytes: best.bytes, status: best.bytes >= minBytes ? 'ok' : 'too-small' };
                    var mid = (lo + hi) / 2;
                    return Promise.resolve(encode(mid)).then(function (b) {
                        if (b <= maxBytes) { lo = mid; best = { quality: mid, bytes: b }; } else hi = mid;
                        return step(i + 1);
                    });
                };
                return step(0);
            });
        });
    }

    var api = { targetSize: targetSize, linkedSide: linkedSide, parsePreset: parsePreset, extensionFor: extensionFor, fileSizeLabel: fileSizeLabel,
        coverCrop: coverCrop, fitQuality: fitQuality };
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
    else (root.QTCalc = root.QTCalc || {}).imageResizer = api;
})(typeof window !== 'undefined' ? window : this);
