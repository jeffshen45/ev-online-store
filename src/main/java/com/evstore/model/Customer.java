package com.evstore.model;

import jakarta.persistence.*;
import java.time.LocalDateTime;

// maps this class to our "customers" table in the database
@Entity
@Table(name = "customers")
public class Customer {

    // primary key, auto increments with each new customer
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // username must be filled out and unique
    @Column(nullable = false, unique = true)
    private String username;

    // email must be unique so duplicate accounts aren't made
    @Column(nullable = false, unique = true)
    private String email;

   
    @Column(nullable = false)     // store the hashed password here, never raw text
    private String password;    

    @Column
    private LocalDateTime lastMaintenanceNotifiedAt;
    
    // ADMIN accounts may manage inventory; a null role (older rows) counts as CUSTOMER
    @Enumerated(EnumType.STRING)
    private Role role = Role.CUSTOMER;
    
    // optional address field, needed for at home test drive bookings
    private String address;

    
    
    public Customer() {}

    public Customer(String username, String email, String password, String address) {
        this.username = username;
        this.email = email;
        this.password = password;
        this.address = address;
    }

    public enum Role { CUSTOMER, ADMIN }
    
    // getters and setters 
    public Long getId() {
    	return id; 
    }
    public void setId(Long id) {
    	this.id = id; 
    }

    public String getUsername() {
    	return username; 
    }
    public void setUsername(String username) {
    	this.username = username; 
    }

    public String getEmail() {
    	return email; 
    }
    public void setEmail(String email) {
    	this.email = email;
    }

    public String getPassword() {
    	return password; 
    }
    public void setPassword(String password) {
    	this.password = password; 
    }

    public String getAddress() {
    	return address; 
    }
    public void setAddress(String address) {
    	this.address = address; 
    }
    public LocalDateTime getLastMaintenanceNotifiedAt() {
        return lastMaintenanceNotifiedAt;
    }

    public void setLastMaintenanceNotifiedAt(LocalDateTime lastMaintenanceNotifiedAt) {
        this.lastMaintenanceNotifiedAt = lastMaintenanceNotifiedAt;
    }
    
    public Role getRole() {
        return role != null ? role : Role.CUSTOMER;
    }

    public void setRole(Role role) {
        this.role = role;
    }

    public boolean isAdmin() {
        return getRole() == Role.ADMIN;
    }
}

