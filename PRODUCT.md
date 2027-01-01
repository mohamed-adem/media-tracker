# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: someone who watches, plays and reads a lot and wants one record of it. They update it in a few seconds on a phone after finishing an episode, chapter or session, and browse or organize on a laptop. Phone and laptop use matter equally; each gets its own layout.

Secondary: first-time visitors opening the shared demo. They should understand the product within seconds without an account. When the two conflict, the real user wins.

## Product Purpose

Media Tracker keeps movies, shows, games and books in one personal library, with status, progress, half-star ratings and reviews. Success means a returning user sees what they are in the middle of immediately and can update it in one or two taps.

## Positioning

One library across four media types, with suggestions that come only from friends' public ratings and always state the reason.

## Operating Context

- Routes: landing, login, register, library (`/dashboard`), For you (`/discover`), lists, friends, inbox (`/notifications`), title detail, own profile, friend profile.
- Search covers TMDB (movies, shows), RAWG (games) and Open Library (books). A provider can fail while others still return results.
- The demo account is shared by all visitors, and its sample data resets daily.

## Capabilities and Constraints

- Statuses: Want to start, In progress, Completed, Paused, Dropped. Progress is a current and optional total number with no unit.
- Entries can be private. Lists are private or shared, ordered, and hold notes.
- The API provides title, year, type and one poster. It has no synopsis, genre, runtime, cast, page count or platform; never show or invent these.
- Friend activity includes review text. Recommendations include a reason.
- Posters arrive in mixed quality and proportions, and some titles have none.
- Redesign scope is the frontend and demo seed data. The API, privacy rules and existing features stay unchanged.
- Stack: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS 4, Playwright.

## Brand Commitments

The name "Media Tracker". No logo or visual identity is binding; the owner asked for the current look to be replaced.

## Evidence on Hand

- Demo library seeded by `scripts/seed-data.mjs`: 13 titles, one list ("Far from Earth"), friends with written reviews.
- No testimonials, user counts or press exist. Do not fabricate them.

## Product Principles

1. What you are in the middle of comes first.
2. Updating takes one or two taps.
3. Cover art identifies titles; the interface stays out of its way.
4. A friend's words are worth more than an average score.
5. Show only what the data supports.

## Accessibility & Inclusion

Keep the keyboard, focus, labelling and contrast work already in the app. Target WCAG 2.2 AA.
