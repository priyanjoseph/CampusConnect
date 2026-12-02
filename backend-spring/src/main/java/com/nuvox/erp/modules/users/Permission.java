package com.nuvox.erp.modules.users;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "permissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Permission {

    @Id
    @Column(length = 36)
    private String id;

    @Column(length = 100, unique = true, nullable = false)
    private String code;

    @Column(name = "display_name", length = 100, nullable = false)
    private String displayName;

    @Column(length = 50, nullable = false)
    private String category;
}

