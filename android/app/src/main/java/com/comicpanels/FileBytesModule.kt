package com.comicpanels

import android.system.Os
import android.util.Base64
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.RandomAccessFile

/**
 * What the plugin does with a note file itself, since the plugin library has no call for it: reading a part of it, backing
 * it up, and adding to its end (TASK-0194; the rules are in NoteAppend). Each runs off the JS thread. The name is this
 * plugin's own, because all plugins share one process.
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

  private fun bytesOf(base64: String): ByteArray = Base64.decode(base64, Base64.DEFAULT)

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

  /** Writes a whole file in place of the one there, for the plugin's own picture. */
  @ReactMethod
  fun writeBytes(path: String, data: String, promise: Promise) = inThread(promise) {
    File(path).writeBytes(bytesOf(data))
    true
  }

  /** The number of a file on the disk, which the MD5 of a page's template ends in. */
  @ReactMethod
  fun inode(path: String, promise: Promise) = inThread(promise) { Os.stat(path).st_ino.toDouble() }

  /**
   * NoteAppend.copy from one file to another, and, when `info` is not empty, that text in a .json file beside the copy.
   * False when nothing was copied.
   */
  @ReactMethod
  fun copyNote(from: String, to: String, replace: Boolean, info: String, promise: Promise) = inThread(promise) {
    val dest = File(to)
    val copied = NoteAppend.copy(File(from), dest, replace)
    if (copied && info.isNotEmpty()) {
      val beside = File(dest.parentFile, dest.nameWithoutExtension + ".json")
      // The text of the backup before is gone first: it must never stand beside this one.
      beside.delete()
      NoteAppend.writeWhole(beside, info)
    }
    copied
  }

  @ReactMethod
  fun appendToNote(path: String, length: Double, end: String, data: String, promise: Promise) = inThread(promise) {
    NoteAppend.append(File(path), length.toLong(), bytesOf(end), bytesOf(data))
  }

  @ReactMethod
  fun cutNote(path: String, length: Double, end: String, start: String, added: Double, size: Double, promise: Promise) = inThread(promise) {
    NoteAppend.cut(File(path), length.toLong(), bytesOf(end), bytesOf(start), added.toLong(), size.toLong())
  }
}
