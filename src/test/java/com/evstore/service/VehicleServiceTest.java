package com.evstore.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.evstore.model.Vehicle;
import com.evstore.repository.VehicleRepository;

@ExtendWith(MockitoExtension.class)
public class VehicleServiceTest {

    // mock the database repo so we dont hit sqlite during unit tests
    @Mock
    private VehicleRepository vehicleRepo;

    private VehicleService vehicleService;

    //setup service instance with mocked repo before every test run
    @BeforeEach
    void setUp() {
        vehicleService = new VehicleService(vehicleRepo);
    }

    // test that two different valid ids return both vehicles in the order selected
    @Test
    void testCompareVehicles_Success() {
        Vehicle car1 = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0);
        Vehicle car2 = new Vehicle("Ford", "Mach-E", 2024, new BigDecimal("52000"), 12000);

        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(car1));
        when(vehicleRepo.findById(2L)).thenReturn(Optional.of(car2));

        List<Vehicle> result = vehicleService.compareVehicles(Arrays.asList(1L, 2L));

        assertEquals(2, result.size());
        assertEquals("Model 3", result.get(0).getModel());
        assertEquals("Mach-E", result.get(1).getModel());
    }

    // the order the customer selected the vehicles in must be kept even if ids are reversed
    @Test
    void testCompareVehicles_KeepsSelectionOrder() {
        Vehicle car1 = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0);
        Vehicle car2 = new Vehicle("Ford", "Mach-E", 2024, new BigDecimal("52000"), 12000);

        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(car1));
        when(vehicleRepo.findById(2L)).thenReturn(Optional.of(car2));

        List<Vehicle> result = vehicleService.compareVehicles(Arrays.asList(2L, 1L));

        assertEquals("Mach-E", result.get(0).getModel());
        assertEquals("Model 3", result.get(1).getModel());
    }

    // comparing only one vehicle is not allowed
    @Test
    void testCompareVehicles_OneId_ThrowsException() {
        assertThrows(IllegalArgumentException.class,
                () -> vehicleService.compareVehicles(Collections.singletonList(1L)));

        verifyNoInteractions(vehicleRepo);
    }

    // comparing more than two vehicles is not allowed
    @Test
    void testCompareVehicles_ThreeIds_ThrowsException() {
        assertThrows(IllegalArgumentException.class,
                () -> vehicleService.compareVehicles(Arrays.asList(1L, 2L, 3L)));

        verifyNoInteractions(vehicleRepo);
    }

    // empty or missing id list is rejected
    @Test
    void testCompareVehicles_NoIds_ThrowsException() {
        assertThrows(IllegalArgumentException.class,
                () -> vehicleService.compareVehicles(Collections.emptyList()));

        assertThrows(IllegalArgumentException.class,
                () -> vehicleService.compareVehicles(null));
    }

    // a vehicle cannot be compared with itself
    @Test
    void testCompareVehicles_DuplicateIds_ThrowsException() {
        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> vehicleService.compareVehicles(Arrays.asList(1L, 1L)));

        assertEquals("Select two different vehicles to compare", ex.getMessage());
        verifyNoInteractions(vehicleRepo);
    }

    // if one of the vehicles was deleted the whole comparison fails with a clear message
    @Test
    void testCompareVehicles_UnknownId_ThrowsException() {
        Vehicle car1 = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0);

        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(car1));
        when(vehicleRepo.findById(99L)).thenReturn(Optional.empty());

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> vehicleService.compareVehicles(Arrays.asList(1L, 99L)));

        assertEquals("Vehicle not found with id: 99", ex.getMessage());
    }
}
