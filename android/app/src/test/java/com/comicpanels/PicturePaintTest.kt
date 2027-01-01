package com.comicpanels

import org.junit.Assert.assertArrayEquals
import org.junit.Assert.assertEquals
import org.junit.Test

/** Runs on a computer: cd android && ./gradlew :app:testDebugUnitTest. The same cases as __tests__/panelPicture.test.ts. */
class PicturePaintTest {
  private val black = PicturePaint.colour(0)

  private fun rect(l: Double, t: Double, r: Double, b: Double) = doubleArrayOf(l, t, r, t, r, b, l, b)

  @Test
  fun aRectangleOnWholePixelsIsPaintedToTheLastPixelAndNoFurther() {
    val out = PicturePaint.paint(10, 8, null, emptyList(), emptyList(), emptyList(), listOf(PicturePaint.Fill(rect(2.0, 3.0, 5.0, 5.0), 157)))
    for (y in 0 until 8) {
      for (x in 0 until 10) {
        assertEquals(if (x in 2..4 && y in 3..4) PicturePaint.colour(157) else 0, out[y * 10 + x])
      }
    }
  }

  @Test
  fun aSlantedEdgeHasHardPixelsByTheirMiddles() {
    val out = PicturePaint.paint(4, 4, null, emptyList(), emptyList(), emptyList(), listOf(PicturePaint.Fill(doubleArrayOf(0.0, 0.0, 4.0, 4.0, 0.0, 4.0), 0)))
    assertArrayEquals(IntArray(16) { i -> if (i % 4 < i / 4) black else 0 }, out)
  }

  @Test
  fun theOldInkIsKeptOnlyRoundThePanelAndNotUnderAWhiteMark() {
    val old = IntArray(8 * 1) { if (it == 7) PicturePaint.colour(200) else if (it == 6) PicturePaint.colour(201) else black }
    val out = PicturePaint.paint(8, 1, old, listOf(PicturePaint.Area(1.0, 0.0, 8.0, 1.0)), listOf(PicturePaint.Area(3.0, 0.0, 5.0, 1.0)), listOf(rect(5.0, 0.0, 6.0, 1.0)), emptyList())
    assertArrayEquals(intArrayOf(0, black, black, 0, 0, 0, PicturePaint.colour(201), 0), out)
  }
}
