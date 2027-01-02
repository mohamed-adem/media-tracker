package com.mediatracker.search;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/media/books")
public class BookPagesController {
    private final ExternalSearchService svc;

    public BookPagesController(ExternalSearchService svc) {
        this.svc = svc;
    }

    @GetMapping("/{workId}/pages")
    public BookPages pages(@PathVariable String workId) {
        // Open Library work ids look like OL893414W. Anything else must not reach its query.
        if (!workId.matches("OL\\d{1,12}W")) throw new IllegalArgumentException("Invalid book id");
        return svc.bookPages(workId);
    }
}
