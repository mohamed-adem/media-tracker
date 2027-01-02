package com.mediatracker.config;

import com.github.benmanes.caffeine.cache.Caffeine;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cache.Cache;
import org.springframework.cache.caffeine.CaffeineCache;

import java.time.Duration;
import java.util.concurrent.Callable;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Supplier;

/** Uses Redis when it is reachable and a small in-process copy when it is not. */
class RedisFallbackCache implements Cache {
    private static final Logger log = LoggerFactory.getLogger(RedisFallbackCache.class);

    private final Cache redis;
    private final Cache local;
    private final AtomicBoolean redisDown = new AtomicBoolean();

    RedisFallbackCache(Cache redis, Duration ttl) {
        this.redis = redis;
        this.local = new CaffeineCache(redis.getName(),
            Caffeine.newBuilder().maximumSize(500).expireAfterWrite(ttl).build());
    }

    @Override
    public String getName() {
        return redis.getName();
    }

    @Override
    public Object getNativeCache() {
        return redis.getNativeCache();
    }

    @Override
    public ValueWrapper get(Object key) {
        ValueWrapper hit = tryRedis(() -> redis.get(key));
        return hit != null ? hit : local.get(key);
    }

    @Override
    @SuppressWarnings("unchecked")
    public <T> T get(Object key, Class<T> type) {
        ValueWrapper hit = get(key);
        return hit == null ? null : (T) hit.get();
    }

    @Override
    @SuppressWarnings("unchecked")
    public <T> T get(Object key, Callable<T> loader) {
        ValueWrapper hit = get(key);
        if (hit != null) return (T) hit.get();
        // The local cache runs one load per key at a time. A failed load throws and is not stored.
        T value = local.get(key, loader);
        tryRedis(() -> {
            redis.put(key, value);
            return null;
        });
        return value;
    }

    @Override
    public void put(Object key, Object value) {
        local.put(key, value);
        tryRedis(() -> {
            redis.put(key, value);
            return null;
        });
    }

    @Override
    public void evict(Object key) {
        local.evict(key);
        tryRedis(() -> {
            redis.evict(key);
            return null;
        });
    }

    @Override
    public void clear() {
        local.clear();
        tryRedis(() -> {
            redis.clear();
            return null;
        });
    }

    private <T> T tryRedis(Supplier<T> operation) {
        try {
            T result = operation.get();
            if (redisDown.compareAndSet(true, false)) log.info("Redis cache {} is reachable again", getName());
            return result;
        } catch (RuntimeException error) {
            // Log the change of state, not every search.
            if (redisDown.compareAndSet(false, true)) {
                log.warn("Redis cache {} is unavailable; using the in-process cache: {}", getName(), error.toString());
            }
            return null;
        }
    }
}
