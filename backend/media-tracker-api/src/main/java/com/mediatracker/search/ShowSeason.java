package com.mediatracker.search;

import java.io.Serializable;

public record ShowSeason(int number, String name, int episodeCount) implements Serializable {}
