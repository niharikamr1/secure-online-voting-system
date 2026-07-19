package com.voting.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "constituency")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Constituency {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "constituency_id")
    private Long constituencyId;

    @Column(name = "constituency_name", nullable = false, length = 255)
    private String constituencyName;

    @Column(name = "state", nullable = false, length = 100)
    private String state;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
    }
}
