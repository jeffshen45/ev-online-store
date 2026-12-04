package com.evstore.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.evstore.dto.AddStockRequest;
import com.evstore.dto.VehicleStockUpdateRequest;
import com.evstore.dto.VehicleTypeRequest;
import com.evstore.model.Vehicle;
import com.evstore.model.VehicleType;
import com.evstore.repository.CartItemRepository;
import com.evstore.repository.VehicleOptionRepository;
import com.evstore.repository.VehicleRepository;
import com.evstore.repository.VehicleReviewRepository;
import com.evstore.repository.VehicleTypeRepository;

@ExtendWith(MockitoExtension.class)
public class AdminVehicleServiceTest {

    // mock the database repo so we dont hit sqlite during unit tests
    @Mock
    private VehicleRepository vehicleRepo;

    @Mock
    private VehicleTypeRepository typeRepo;

    @Mock
    private VehicleOptionRepository optionRepo;

    @Mock
    private CartItemRepository cartRepo;

    @Mock
    private VehicleReviewRepository reviewRepo;

    private AdminVehicleService adminVehicleService;

    //setupp service instance with mocked repo before every test run
    @BeforeEach
    void setUp() {
        adminVehicleService = new AdminVehicleService(vehicleRepo, typeRepo, optionRepo, cartRepo, reviewRepo);
    }

    // test checking that admin can fetch the entire list of cars in inventory
    @Test
    void testGetAllVehicles_ReturnsList() {
        Vehicle car1 = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0);
        Vehicle car2 = new Vehicle("Ford", "Mach-E", 2024, new BigDecimal("52000"), 12000);

        when(vehicleRepo.findAll()).thenReturn(Arrays.asList(car1, car2));

        List<Vehicle> result = adminVehicleService.getAllVehicles();
        assertEquals(2, result.size());
        verify(vehicleRepo, times(1)).findAll();
    }

    // verify fetching a specific car by its id works properly
    @Test
    void testGetVehicleById_Success() {
        Vehicle car = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0);
        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(car));

        Optional<Vehicle> found = adminVehicleService.getVehicleById(1L);
        
        assertTrue(found.isPresent());
        assertEquals("Model 3", found.get().getModel());
    }

    // test adding a brand new vehicle to stock and verify default status gets set to AVAILABLE
    @Test
    void testAddVehicle_Success() {
        Vehicle car = new Vehicle("Hyundai", "Ioniq 5", 2024, new BigDecimal("42000"), 5000);
        when(vehicleRepo.save(any(Vehicle.class))).thenReturn(car);
        when(typeRepo.save(any(VehicleType.class))).thenAnswer(i -> i.getArgument(0));

        Vehicle saved = adminVehicleService.addVehicle(car);
        assertNotNull(saved);
        assertEquals("Ioniq 5", saved.getModel());
        assertEquals(Vehicle.AvailabilityStatus.AVAILABLE, saved.getAvailability());
        verify(vehicleRepo, times(1)).save(car);
    }

    // ensure validation catches empty make and throws illegal argument exception
    @Test
    void testAddVehicle_MissingMake_ThrowsException() {
        Vehicle car = new Vehicle("", "Ioniq 5", 2024, new BigDecimal("42000"), 5000);
        Exception ex = assertThrows(IllegalArgumentException.class, () -> adminVehicleService.addVehicle(car));
        assertEquals("Make cannot be empty", ex.getMessage());
    }

    // test updating stock details like mileage, price, and changing availabiliyty to RESERVED
    @Test
    void testUpdateVehicleStock_Success() {
        Vehicle car = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 100);
        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(car));
        when(vehicleRepo.save(any(Vehicle.class))).thenAnswer(i -> i.getArgument(0));
        VehicleStockUpdateRequest req = new VehicleStockUpdateRequest(500, new BigDecimal("43000"), "RESERVED");
        Vehicle updated = adminVehicleService.updateVehicleStock(1L, req);

        assertEquals(500, updated.getMileage());
        assertEquals(new BigDecimal("43000"), updated.getPrice());
        assertEquals(Vehicle.AvailabilityStatus.RESERVED, updated.getAvailability());
    }

    // test that passing a bogus status string throws validation error
    @Test
    void testUpdateVehicleStock_InvalidStatus_ThrowsException() {
        Vehicle car = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 100);
        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(car));

        VehicleStockUpdateRequest req = new VehicleStockUpdateRequest(null, null, "NOT_REAL_STATUS");
        assertThrows(IllegalArgumentException.class, () -> adminVehicleService.updateVehicleStock(1L, req));
    }

    //test deleting an existing vehicle from inventory
    @Test
    void testDeleteVehicle_Success() {
        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0)));
        doNothing().when(vehicleRepo).deleteById(1L);
        assertDoesNotThrow(() -> adminVehicleService.deleteVehicle(1L));
        verify(vehicleRepo, times(1)).deleteById(1L);
    }

    
    // verify that attempting to delete a vehicle id that doesn't exist throws an exception
    @Test
    void testDeleteVehicle_NotFound_ThrowsException() {
        when(vehicleRepo.findById(99L)).thenReturn(Optional.empty());
        Exception ex = assertThrows(IllegalArgumentException.class, () -> adminVehicleService.deleteVehicle(99L));
        assertTrue(ex.getMessage().contains("Cannot delete"));
    }

    // ---- vehicle types ----

    private VehicleTypeRequest typeRequest(String make, String model) {
        VehicleTypeRequest req = new VehicleTypeRequest();
        req.setMake(make);
        req.setModel(model);
        req.setFuelType("ELECTRIC");
        req.setTransmission("AUTOMATIC");
        req.setHorsepower(300);
        req.setSeatingCapacity(5);
        req.setBasePrice(new BigDecimal("40000"));
        return req;
    }

    @Test
    void testAddVehicleType_Success() {
        when(typeRepo.existsByMakeIgnoreCaseAndModelIgnoreCase("Kia", "EV6")).thenReturn(false);
        when(typeRepo.save(any(VehicleType.class))).thenAnswer(i -> i.getArgument(0));

        VehicleType created = adminVehicleService.addVehicleType(typeRequest(" Kia ", "EV6"));

        assertEquals("Kia", created.getMake());
        assertEquals(Vehicle.FuelType.ELECTRIC, created.getFuelType());
        assertEquals(Vehicle.Transmission.AUTOMATIC, created.getTransmission());
    }

    @Test
    void testAddVehicleType_Duplicate_ThrowsException() {
        when(typeRepo.existsByMakeIgnoreCaseAndModelIgnoreCase("Kia", "EV6")).thenReturn(true);

        Exception ex = assertThrows(IllegalArgumentException.class,
                () -> adminVehicleService.addVehicleType(typeRequest("Kia", "EV6")));
        assertTrue(ex.getMessage().contains("already exists"));
        verify(typeRepo, never()).save(any());
    }

    @Test
    void testAddVehicleType_InvalidFuel_ThrowsException() {
        VehicleTypeRequest req = typeRequest("Kia", "EV6");
        req.setFuelType("DIESEL");

        assertThrows(IllegalArgumentException.class, () -> adminVehicleService.addVehicleType(req));
    }

    @Test
    void testRemoveVehicleType_DeletesStockAndType() {
        VehicleType type = new VehicleType("Kia", "EV6", Vehicle.FuelType.ELECTRIC,
                Vehicle.Transmission.AUTOMATIC, 300, 5, new BigDecimal("40000"));
        Vehicle car = new Vehicle("Kia", "EV6", 2025, new BigDecimal("40000"), 0);
        when(typeRepo.findById(7L)).thenReturn(Optional.of(type));
        when(vehicleRepo.countByVehicleTypeIdAndAvailability(7L, Vehicle.AvailabilityStatus.RESERVED)).thenReturn(0L);
        when(vehicleRepo.findByVehicleTypeId(7L)).thenReturn(List.of(car));

        adminVehicleService.removeVehicleType(7L);

        verify(optionRepo).deleteByVehicle_Id(any());
        verify(cartRepo).deleteByVehicle_Id(any());
        verify(reviewRepo).deleteByVehicle_Id(any());
        verify(vehicleRepo).deleteById(any());
        verify(typeRepo).deleteById(7L);
    }

    @Test
    void testRemoveVehicleType_WithReservedStock_IsRefused() {
        VehicleType type = new VehicleType("Kia", "EV6", null, null, null, null, null);
        when(typeRepo.findById(7L)).thenReturn(Optional.of(type));
        when(vehicleRepo.countByVehicleTypeIdAndAvailability(7L, Vehicle.AvailabilityStatus.RESERVED)).thenReturn(2L);

        Exception ex = assertThrows(IllegalArgumentException.class, () -> adminVehicleService.removeVehicleType(7L));
        assertTrue(ex.getMessage().contains("reserved"));
        verify(typeRepo, never()).deleteById(any());
        verify(vehicleRepo, never()).deleteById(any());
    }

    // ---- stock ----

    private AddStockRequest stockRequest(int quantity) {
        AddStockRequest req = new AddStockRequest();
        req.setQuantity(quantity);
        req.setModelYear(2025);
        req.setPrice(new BigDecimal("41000"));
        req.setMileage(0);
        req.setCondition("FACTORY_NEW");
        req.setColour("Black");
        return req;
    }

    @Test
    void testAddStock_CreatesAvailableVehiclesOfThatType() {
        VehicleType type = new VehicleType("Kia", "EV6", Vehicle.FuelType.ELECTRIC,
                Vehicle.Transmission.AUTOMATIC, 300, 5, new BigDecimal("40000"));
        when(typeRepo.findById(7L)).thenReturn(Optional.of(type));
        when(vehicleRepo.save(any(Vehicle.class))).thenAnswer(i -> i.getArgument(0));

        List<Vehicle> created = adminVehicleService.addStock(7L, stockRequest(3));

        assertEquals(3, created.size());
        for (Vehicle v : created) {
            assertEquals("Kia", v.getMake());
            assertEquals("EV6", v.getModel());
            assertEquals(Vehicle.AvailabilityStatus.AVAILABLE, v.getAvailability());
            assertEquals(Vehicle.FuelType.ELECTRIC, v.getFuelType());
        }
        // four default options per car
        verify(optionRepo, times(12)).save(any());
    }

    @Test
    void testAddStock_InvalidQuantity_ThrowsException() {
        VehicleType type = new VehicleType("Kia", "EV6", null, null, null, null, new BigDecimal("40000"));
        when(typeRepo.findById(7L)).thenReturn(Optional.of(type));

        assertThrows(IllegalArgumentException.class, () -> adminVehicleService.addStock(7L, stockRequest(0)));
        assertThrows(IllegalArgumentException.class, () -> adminVehicleService.addStock(7L, stockRequest(500)));
        verify(vehicleRepo, never()).save(any());
    }

    @Test
    void testAddStock_UnknownType_ThrowsException() {
        when(typeRepo.findById(99L)).thenReturn(Optional.empty());

        assertThrows(IllegalArgumentException.class, () -> adminVehicleService.addStock(99L, stockRequest(1)));
    }

    // ---- sold status ----

    @Test
    void testUpdateVehicleStock_AdminCanMarkSold() {
        Vehicle car = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 100);
        when(vehicleRepo.findById(1L)).thenReturn(Optional.of(car));
        when(vehicleRepo.save(any(Vehicle.class))).thenAnswer(i -> i.getArgument(0));

        Vehicle updated = adminVehicleService.updateVehicleStock(1L, new VehicleStockUpdateRequest(null, null, "sold"));

        assertEquals(Vehicle.AvailabilityStatus.SOLD, updated.getAvailability());
    }
}
