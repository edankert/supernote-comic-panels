package com.comicpanels

import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.max
import kotlin.math.min

/**
 * The pixels of the panel picture (TASK-0197), with no Android classes in it so a JUnit test can run it on a computer. It
 * paints as `rasterise` in src/panel-picture.ts does: a pixel is painted when its middle lies inside a polygon, with hard
 * edges. A pixel is ARGB, 0 for see-through.
 */
object PicturePaint {
  /** A polygon as x, y, x, y, ... */
  class Fill(val poly: DoubleArray, val grey: Int)

  /** A rectangle as left, top, right, bottom. */
  class Area(val left: Double, val top: Double, val right: Double, val bottom: Double)

  fun colour(grey: Int): Int = (0xFF shl 24) or (grey shl 16) or (grey shl 8) or grey

  private fun paint(out: IntArray, width: Int, height: Int, poly: DoubleArray, value: Int) {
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
        if (to > from) out.fill(value, y * width + from, y * width + to)
        k += 2
      }
    }
  }

  private fun each(area: Area, width: Int, height: Int, at: (Int) -> Unit) {
    for (y in max(0, floor(area.top).toInt()) until min(height, ceil(area.bottom).toInt())) {
      for (x in max(0, floor(area.left).toInt()) until min(width, ceil(area.right).toInt())) {
        at(y * width + x)
      }
    }
  }

  /**
   * The picture. `old` holds the pixels of the old picture, or null: its ink (the rule of `InkCells.isInk`) is kept, black or in its grey,
   * inside `keep`, outside `not` and nowhere under `erase`. The fills go on top.
   */
  fun paint(width: Int, height: Int, old: IntArray?, keep: List<Area>, not: List<Area>, erase: List<DoubleArray>, fills: List<Fill>): IntArray {
    val out = IntArray(width * height)
    if (old != null) {
      keep.forEach { r -> each(r, width, height) { i -> if (InkCells.isInk(old[i])) out[i] = colour(InkCells.greyOf(old[i])) } }
      not.forEach { r -> each(r, width, height) { i -> out[i] = 0 } }
      erase.forEach { paint(out, width, height, it, 0) }
    }
    fills.forEach { paint(out, width, height, it.poly, colour(it.grey)) }
    return out
  }
}
