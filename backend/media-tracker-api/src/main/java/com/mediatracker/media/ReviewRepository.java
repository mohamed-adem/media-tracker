package com.mediatracker.media;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List; 
import java.util.Optional; 
import java.util.UUID;
import java.util.Collection;
import org.springframework.data.jpa.repository.EntityGraph;

public interface ReviewRepository extends JpaRepository<Review, UUID> {
  @EntityGraph(attributePaths = "media")
  List<Review> findByUserIdOrderByUpdatedAtDesc(UUID userId);

  @EntityGraph(attributePaths = "media")
  @Query("""
      select r from Review r
      where r.userId in :userIds
        and exists (
          select 1 from LibraryEntry e
          where e.userId = r.userId and e.media = r.media and e.privateEntry = false
        )
      order by r.updatedAt desc, r.id desc
      """)
  List<Review> findLatestPublicReviews(@Param("userIds") Collection<UUID> userIds, Pageable page);

  Optional<Review> findByUserIdAndMedia_Id(UUID userId, UUID mediaId);
  List<Review> findByUserIdInAndMedia_IdOrderByUpdatedAtDesc(Collection<UUID> userIds, UUID mediaId);
  void deleteByUserIdAndMedia_Id(UUID userId, UUID mediaId);
}
