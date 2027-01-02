package com.mediatracker.library;

import com.mediatracker.media.MediaKind;

public enum ProgressUnit {
    PAGES(MediaKind.BOOK),
    HOURS(MediaKind.GAME);

    private final MediaKind kind;

    ProgressUnit(MediaKind kind) {
        this.kind = kind;
    }

    public boolean measures(MediaKind kind) {
        return this.kind == kind;
    }
}
