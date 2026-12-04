package com.evstore.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.evstore.dto.AddStockRequest;
import com.evstore.dto.VehicleTypeRequest;
import com.evstore.dto.VehicleTypeResponse;
import com.evstore.model.Vehicle;
import com.evstore.model.VehicleType;
import com.evstore.service.AdminVehicleService;

// vehicle type and stock management; admin only (see AdminAccessInterceptor)
@RestController
@RequestMapping("/api/admin/vehicle-types")
public class AdminVehicleTypeController {

    private final AdminVehicleService adminVehicleService;

    public AdminVehicleTypeController(AdminVehicleService adminVehicleService) {
        this.adminVehicleService = adminVehicleService;
    }

    // list every vehicle type with its stock counts
    @GetMapping
    public ResponseEntity<List<VehicleTypeResponse>> listTypes() {
        return ResponseEntity.ok(adminVehicleService.listVehicleTypes());
    }

    // add a new vehicle type
    @PostMapping
    public ResponseEntity<?> addType(@RequestBody VehicleTypeRequest req) {
        try {
            VehicleType created = adminVehicleService.addVehicleType(req);
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(new VehicleTypeResponse(created, 0, 0, 0));
        } catch (IllegalArgumentException e) {
            return error(e);
        }
    }

    // remove a vehicle type and all of its stock
    @DeleteMapping("/{id}")
    public ResponseEntity<?> removeType(@PathVariable Long id) {
        try {
            adminVehicleService.removeVehicleType(id);
            Map<String, String> res = new HashMap<>();
            res.put("message", "Vehicle type " + id + " removed");
            return ResponseEntity.ok(res);
        } catch (IllegalArgumentException e) {
            return error(e);
        }
    }

    // add stock (one or more cars) of an existing type
    @PostMapping("/{id}/stock")
    public ResponseEntity<?> addStock(@PathVariable Long id, @RequestBody AddStockRequest req) {
        try {
            List<Vehicle> created = adminVehicleService.addStock(id, req);
            return ResponseEntity.status(HttpStatus.CREATED).body(created);
        } catch (IllegalArgumentException e) {
            return error(e);
        }
    }

    private ResponseEntity<Map<String, String>> error(IllegalArgumentException e) {
        Map<String, String> err = new HashMap<>();
        err.put("error", e.getMessage());
        return ResponseEntity.badRequest().body(err);
    }
}
