package com.comicpanels

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import java.io.File

/**
 * Decodes the template picture natively. Android's own PNG decoder replaces the JavaScript unpack and row unfilter,
 * which took about 25 s on the tablet (TASK-0008). The ink rule is the one in src/pixels.ts: a pixel is ink when its
 * alpha is above 128 and 299r + 587g + 114b is below 128000; a cell of cell x cell pixels is ink when any pixel in it is.
 */
class TemplateDecoderModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName(): String = "ComicPanelsTemplateDecoder"

  /**
   * Resolves { width, height, cols, rows, cell, bits, ms }. "bits" is a base64 string: cell index i = row * cols + col
   * is bit (i % 8) of byte (i / 8), counting from the lowest bit (src/pixels.ts, unpackInkBits, reads it back).
   * With cell 1 the answer is every ink pixel. With a larger cell it is the walls: template ink thinner than
   * TEMPLATE_WALL_MIN_THICKNESS_PX or shorter than TEMPLATE_WALL_MIN_LENGTH_PX is left out (InkCells.packWalls), and
   * "wallMs" says how long that took.
   */
  @ReactMethod
  fun inkMapFromPng(path: String, cell: Int, promise: Promise) {
    // Off the JS thread: the decode takes a moment and the screen must keep redrawing.
    Thread {
      try {
        promise.resolve(decode(path, cell))
      } catch (t: Throwable) {
        promise.reject("E_TEMPLATE_DECODE", t.message ?: t.toString(), t)
      }
    }.start()
  }

  /**
   * Resolves the time each file was last changed, in ms since 1970, in the order of the paths, and 0 for a file that is
   * not there. The Templates page lists the newest first; the file list of sn-plugin-lib gives no time (TASK-0122).
   */
  @ReactMethod
  fun modifiedTimes(paths: ReadableArray, promise: Promise) {
    try {
      val times = Arguments.createArray()
      for (i in 0 until paths.size()) {
        times.pushDouble(File(paths.getString(i) ?: "").lastModified().toDouble())
      }
      promise.resolve(times)
    } catch (t: Throwable) {
      promise.reject("E_MODIFIED_TIMES", t.message ?: t.toString(), t)
    }
  }

  private fun numbers(rows: ReadableArray, count: Int): List<DoubleArray> =
    (0 until rows.size()).map { i ->
      val row = rows.getArray(i)!!
      DoubleArray(count) { row.getDouble(it) }
    }

  private fun areas(rows: ReadableArray): List<PicturePaint.Area> =
    numbers(rows, 4).map { PicturePaint.Area(it[0], it[1], it[2], it[3]) }

  private fun points(row: ReadableArray, from: Int): DoubleArray = DoubleArray(row.size() - from) { row.getDouble(from + it) }

  /**
   * Writes the picture of the page with the user's drawing only (TASK-0199): the picture at `pagePath` less what
   * `DrawingPicture.subtract` takes out, with the background picture at `backPath` (none when empty) and the areas of
   * `erase`, rows of x, y, x, y, ....
   */
  @ReactMethod
  fun drawingPicture(pagePath: String, backPath: String, outPath: String, erase: ReadableArray, keep: ReadableArray, promise: Promise) {
    Thread {
      try {
        fun read(path: String): Pair<IntArray, Pair<Int, Int>> {
          val options = BitmapFactory.Options().apply {
            inPreferredConfig = Bitmap.Config.ARGB_8888
            inPremultiplied = false
          }
          val bitmap = BitmapFactory.decodeFile(path, options) ?: throw IllegalStateException("BitmapFactory could not decode " + path)
          try {
            val pixels = IntArray(bitmap.width * bitmap.height).also { bitmap.getPixels(it, 0, bitmap.width, 0, 0, bitmap.width, bitmap.height) }
            return Pair(pixels, Pair(bitmap.width, bitmap.height))
          } finally {
            bitmap.recycle()
          }
        }
        val (page, size) = read(pagePath)
        var back: IntArray? = null
        if (backPath.isNotEmpty()) {
          val (pixels, backSize) = read(backPath)
          require(backSize == size) { "the background picture is " + backSize.first + " x " + backSize.second }
          back = pixels
        }
        fun polygons(rows: ReadableArray) = (0 until rows.size()).map { points(rows.getArray(it)!!, 0) }
        val out = DrawingPicture.subtract(page, back, size.first, size.second, polygons(erase), polygons(keep))
        val picture = Bitmap.createBitmap(size.first, size.second, Bitmap.Config.ARGB_8888)
        try {
          picture.setPixels(out, 0, size.first, 0, 0, size.first, size.second)
          File(outPath).outputStream().use { if (!picture.compress(Bitmap.CompressFormat.PNG, 100, it)) throw IllegalStateException("the PNG was not written") }
        } finally {
          picture.recycle()
        }
        promise.resolve(true)
      } catch (t: Throwable) {
        promise.reject("E_DRAWING_PICTURE", t.message ?: t.toString(), t)
      }
    }.start()
  }

  /**
   * Writes the panel picture (TASK-0197) as a PNG of width x height with a see-through ground, painted by
   * `PicturePaint.paint`. `fills` holds rows of grey, x, y, x, y, ...; `keep` and `not` rows of left, top, right, bottom;
   * `erase` rows of x, y, x, y, .... `oldPath` is the old picture whose ink is partly kept, or an empty text.
   */
  @ReactMethod
  fun panelPicture(path: String, width: Int, height: Int, oldPath: String, keep: ReadableArray, not: ReadableArray, erase: ReadableArray, fills: ReadableArray, promise: Promise) {
    Thread {
      try {
        var old: IntArray? = null
        if (oldPath.isNotEmpty()) {
          val options = BitmapFactory.Options().apply {
            inPreferredConfig = Bitmap.Config.ARGB_8888
            inPremultiplied = false
          }
          val bitmap = BitmapFactory.decodeFile(oldPath, options) ?: throw IllegalStateException("BitmapFactory could not decode " + oldPath)
          try {
            require(bitmap.width == width && bitmap.height == height) { "the old picture is " + bitmap.width + " x " + bitmap.height }
            old = IntArray(width * height).also { bitmap.getPixels(it, 0, width, 0, 0, width, height) }
          } finally {
            bitmap.recycle()
          }
        }
        val pixels = PicturePaint.paint(
          width,
          height,
          old,
          areas(keep),
          areas(not),
          (0 until erase.size()).map { points(erase.getArray(it)!!, 0) },
          (0 until fills.size()).map { i ->
            val row = fills.getArray(i)!!
            PicturePaint.Fill(points(row, 1), row.getInt(0))
          },
        )
        val picture = Bitmap.createBitmap(width, height, Bitmap.Config.ARGB_8888)
        try {
          picture.setPixels(pixels, 0, width, 0, 0, width, height)
          File(path).outputStream().use { if (!picture.compress(Bitmap.CompressFormat.PNG, 100, it)) throw IllegalStateException("the PNG was not written") }
        } finally {
          picture.recycle()
        }
        promise.resolve(true)
      } catch (t: Throwable) {
        promise.reject("E_PANEL_PICTURE", t.message ?: t.toString(), t)
      }
    }.start()
  }

  private fun decode(path: String, cell: Int) = run {
    require(cell > 0) { "cell must be positive" }
    val started = System.nanoTime()
    val options = BitmapFactory.Options().apply {
      inPreferredConfig = Bitmap.Config.ARGB_8888
      inPremultiplied = false
    }
    val bitmap = BitmapFactory.decodeFile(path, options) ?: throw IllegalStateException("BitmapFactory could not decode " + path)
    try {
      val width = bitmap.width
      val height = bitmap.height
      val cols = InkCells.cellsAcross(width, cell)
      val rows = InkCells.cellsAcross(height, cell)
      val band = 64
      val pixels = IntArray(width * band)
      var wallMs = -1.0
      // The pixels of exactly the two greys (TASK-0201), at one cell per pixel and only when there are some.
      var dark: ByteArray? = null
      var light: ByteArray? = null
      val bytes: ByteArray
      if (cell == 1) {
        bytes = ByteArray(InkCells.byteCount(width, height, cell))
        var y0 = 0
        while (y0 < height) {
          val n = minOf(band, height - y0)
          bitmap.getPixels(pixels, 0, width, 0, y0, width, n)
          InkCells.packRows(pixels, width, y0, n, cell, bytes)
          val d = dark ?: ByteArray(bytes.size)
          if (InkCells.packGrey(pixels, width, y0, n, InkCells.DARK_GREY, d)) dark = d
          val l = light ?: ByteArray(bytes.size)
          if (InkCells.packGrey(pixels, width, y0, n, InkCells.LIGHT_GREY, l)) light = l
          y0 += n
        }
      } else {
        // An upright run of 48 px crosses the bands, so the whole picture's ink is kept (one byte per pixel) first.
        val ink = ByteArray(width * height)
        var y0 = 0
        while (y0 < height) {
          val n = minOf(band, height - y0)
          bitmap.getPixels(pixels, 0, width, 0, y0, width, n)
          InkCells.inkRows(pixels, width, y0, n, ink)
          y0 += n
        }
        val wallStarted = System.nanoTime()
        bytes = InkCells.packWalls(ink, width, height, cell)
        wallMs = (System.nanoTime() - wallStarted) / 1_000_000.0
      }
      Arguments.createMap().apply {
        putInt("width", width)
        putInt("height", height)
        putInt("cols", cols)
        putInt("rows", rows)
        putInt("cell", cell)
        putString("bits", Base64.encodeToString(bytes, Base64.NO_WRAP))
        putDouble("ms", (System.nanoTime() - started) / 1_000_000.0)
        if (wallMs >= 0) putDouble("wallMs", wallMs)
        dark?.let { putString("dark", Base64.encodeToString(it, Base64.NO_WRAP)) }
        light?.let { putString("light", Base64.encodeToString(it, Base64.NO_WRAP)) }
      }
    } finally {
      bitmap.recycle()
    }
  }
}
