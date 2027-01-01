package com.comicpanels

import org.junit.Assert.assertEquals
import org.junit.Test

/** TASK-0199 step 5: what the picture of the drawing keeps. */
class DrawingPictureTest {
  private val white = -1
  private val black = 0xFF shl 24
  private val size = 60

  private fun page(vararg rects: IntArray): IntArray {
    val p = IntArray(size * size) { white }
    for ((l, t, r, b) in rects.map { it.toList() }) {
      for (y in t until b) for (x in l until r) p[y * size + x] = black
    }
    return p
  }

  private fun at(p: IntArray, x: Int, y: Int) = p[y * size + x]

  private val border = intArrayOf(0, 26, 60, 34)

  @Test
  fun theBorderGoesWithItsSoftEdgeAndTheDrawingBesideItStays() {
    val back = page(border)
    val shown = page(border, intArrayOf(10, 5, 20, 12))
    // A soft edge: light grey one row above the border.
    for (x in 0 until size) shown[25 * size + x] = 0xFFCCCCCC.toInt()
    val out = DrawingPicture.subtract(shown, back, size, size, emptyList())
    for (y in 25..34) assertEquals(white, at(out, 30, y))
    assertEquals(black, at(out, 15, 8))
  }

  @Test
  fun aStrokeAcrossTheBorderStaysAndOneThatStopsAtItLeavesAGap() {
    val back = page(border)
    val shown = page(border, intArrayOf(20, 10, 23, 50), intArrayOf(40, 10, 43, 26))
    val out = DrawingPicture.subtract(shown, back, size, size, emptyList())
    for (y in 10 until 50) assertEquals(black, at(out, 21, y))
    for (y in 25..34) assertEquals(white, at(out, 41, y))
    assertEquals(black, at(out, 41, 20))
    assertEquals(white, at(out, 5, 30))
  }

  @Test
  fun theBackgroundStaysInAnAreaToKeepAndALineThereStillGoes() {
    val half = listOf(doubleArrayOf(0.0, 20.0, 30.0, 20.0, 30.0, 40.0, 0.0, 40.0))
    val out = DrawingPicture.subtract(page(border), page(border), size, size, emptyList(), half)
    assertEquals(black, at(out, 10, 30))
    assertEquals(white, at(out, 45, 30))
    val line = listOf(doubleArrayOf(0.0, 25.0, 60.0, 25.0, 60.0, 35.0, 0.0, 35.0))
    assertEquals(white, at(DrawingPicture.subtract(page(border), page(border), size, size, line, half), 10, 30))
  }

  @Test
  fun aLineByItsAreaGoesWithoutABackground() {
    val out = DrawingPicture.subtract(page(border), null, size, size, listOf(doubleArrayOf(0.0, 25.0, 60.0, 25.0, 60.0, 35.0, 0.0, 35.0)))
    assertEquals(white, at(out, 30, 30))
  }
}
