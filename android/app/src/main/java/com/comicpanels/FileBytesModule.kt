package com.comicpanels

import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.RandomAccessFile

/**
 * A part of a file, and a new file written whole (TASK-0151): the plugin reads the saved note and writes sticker files,
 * and the plugin library has no call for either. Each runs off the JS thread. The name is this plugin's own, because all
 * plugins share one process.
 */
class FileBytesModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {

  override fun getName(): String = "ComicPanelsFileBytes"

  private fun inThread(promise: Promise, work: () -> Any) {
    Thread {
      try {
        promise.resolve(work())
      } catch (t: Throwable) {
        promise.reject("E_FILE_BYTES", t.message ?: t.toString(), t)
      }
    }.start()
  }

  @ReactMethod
  fun fileSize(path: String, promise: Promise) = inThread(promise) {
    val file = File(path)
    require(file.isFile) { "there is no file " + path }
    file.length().toDouble()
  }

  /** Resolves length bytes from start as base64. Rejects when the file ends before. */
  @ReactMethod
  fun readRange(path: String, start: Double, length: Double, promise: Promise) = inThread(promise) {
    val bytes = ByteArray(length.toInt())
    RandomAccessFile(path, "r").use {
      it.seek(start.toLong())
      it.readFully(bytes)
    }
    Base64.encodeToString(bytes, Base64.NO_WRAP)
  }

  /** Writes a whole new file. Rejects when it exists. Resolves the number of bytes. */
  @ReactMethod
  fun writeNewFile(path: String, data: String, promise: Promise) = inThread(promise) {
    val file = File(path)
    require(!file.exists()) { "the file exists: " + path }
    val bytes = Base64.decode(data, Base64.DEFAULT)
    file.writeBytes(bytes)
    bytes.size.toDouble()
  }
}
