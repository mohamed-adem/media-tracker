package com.mediatracker.search;

import java.io.Serializable;

/** The median page count across a book's editions, or null when none is recorded. */
public record BookPages(Integer pages) implements Serializable {}
