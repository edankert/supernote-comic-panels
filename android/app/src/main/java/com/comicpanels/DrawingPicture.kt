package com.comicpanels

import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/**
 * The picture of the page with the user's drawing only (TASK-0199, step 5), with no Android classes in it so a JUnit test
 * can run it on a computer. It takes from the picture of the page what the picture of the background holds, and what lies
 * in the areas of this plugin's lines and the user's panel borders. What the background holds in the areas of `keep` stays,
 * for a panel whose border is not straight. Pixels are ARGB.
 */
object DrawingPicture {
  private const val WHITE = -1
  /** A pixel of the background lighter than this is paper: the soft edge of a border still counts as border. */
  private const val PAPER = 250
  /** A pixel of the page darker than this may be drawing. */
  private const val DARK = 160
  /** How far across a removed border the drawing is looked for on each side. */
  private const val REACH = 24
  private val WAYS = intArrayOf(1, 0, 0, 1, 1, 1, 1, -1)

  /** The brightness of a pixel laid on white, 0 to 255. */
  private fun light(argb: Int): Int {
    val a = argb ushr 24
    val l = (299 * ((argb shr 16) and 0xFF) + 587 * ((argb shr 8) and 0xFF) + 114 * (argb and 0xFF)) / 1000
    return 255 - (255 - l) * a / 255
  }

  /**
   * `page` with what is not the user's drawing turned white. A pixel goes when the background has something there or one
   * pixel away, or when it lies in one of the `erase` polygons (x, y, x, y, ...). It stays after all when it is dark and,
   * along one of four directions, the first pixel that does not go is dark on both sides within REACH: a stroke that
   * crosses the border.
   */
  fun subtract(page: IntArray, back: IntArray?, width: Int, height: Int, erase: List<DoubleArray>, keep: List<DoubleArray> = emptyList()): IntArray {
    val gone = BooleanArray(width * height)
    if (back != null) {
      for (y in 0 until height) {
        for (x in 0 until width) {
          if (light(back[y * width + x]) >= PAPER) continue
          for (ny in max(0, y - 1)..min(height - 1, y + 1)) {
            for (nx in max(0, x - 1)..min(width - 1, x + 1)) gone[ny * width + nx] = true
          }
        }
      }
    }
    if (keep.isNotEmpty()) {
      val kept = BooleanArray(width * height)
      keep.forEach { mark(kept, width, height, it) }
      for (i in gone.indices) if (kept[i]) gone[i] = false
    }
    erase.forEach { mark(gone, width, height, it) }
    val out = page.copyOf()
    fun drawingAt(x: Int, y: Int, dx: Int, dy: Int): Boolean {
      for (step in 1..REACH) {
        val px = x + dx * step
        val py = y + dy * step
        if (px < 0 || py < 0 || px >= width || py >= height) return false
        val i = py * width + px
        if (!gone[i]) return light(page[i]) < DARK
      }
      return false
    }
    for (y in 0 until height) {
      for (x in 0 until width) {
        val i = y * width + x
        if (!gone[i]) continue
        var keep = false
        if (light(page[i]) < DARK) {
          var w = 0
          while (!keep && w < WAYS.size) {
            keep = drawingAt(x, y, WAYS[w], WAYS[w + 1]) && drawingAt(x, y, -WAYS[w], -WAYS[w + 1])
            w += 2
          }
        }
        if (!keep) out[i] = WHITE
      }
    }
    return out
  }

  /** Marks the pixels whose middle lies inside the polygon. */
  private fun mark(out: BooleanArray, width: Int, height: Int, poly: DoubleArray) {
    val n = poly.size / 2
    if (n < 3) return
    var low = poly[1]
    var high = poly[1]
    for (i in 0 until n) {
      low = min(low, poly[2 * i + 1])
      high = max(high, poly[2 * i + 1])
    }
    val xs = DoubleArray(n)
    for (y in max(0, floor(low).toInt()) until min(height, ceil(high).toInt())) {
      val middle = y + 0.5
      var count = 0
      var j = n - 1
      for (i in 0 until n) {
        val ay = poly[2 * i + 1]
        val by = poly[2 * j + 1]
        if ((ay > middle) != (by > middle)) {
          val ax = poly[2 * i]
          xs[count++] = ax + (poly[2 * j] - ax) * (middle - ay) / (by - ay)
        }
        j = i
      }
      xs.sort(0, count)
      var k = 0
      while (k + 1 < count) {
        val from = max(0, ceil(xs[k] - 0.5 - 1e-6).toInt())
        val to = min(width, ceil(xs[k + 1] - 0.5 - 1e-6).toInt())
        if (to > from) out.fill(true, y * width + from, y * width + to)
        k += 2
      }
    }
  }
}
