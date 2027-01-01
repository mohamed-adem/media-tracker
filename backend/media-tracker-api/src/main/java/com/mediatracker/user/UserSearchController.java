package com.mediatracker.user;

import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/users")
public class UserSearchController {

    private final UserRepository users;

    public UserSearchController(UserRepository users) {
        this.users = users;
    }

    public record UserSummary(UUID id, String displayName) {}

    @GetMapping("/search")
    public List<UserSummary> search(@RequestParam("q") String q) {
        if (q == null || q.isBlank()) return List.of();

        // Emails match only in full and are never returned, so search cannot be used to harvest them.
        String query = q.trim();
        return users.findTop20ByEmailIgnoreCaseOrDisplayNameContainingIgnoreCase(query, query)
                .stream()
                .map(u -> new UserSummary(u.getId(), u.getDisplayName()))
                .toList();
    }

}
