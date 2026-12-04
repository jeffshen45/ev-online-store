package com.evstore.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.evstore.model.CartItem;
import com.evstore.model.Customer;
import com.evstore.model.PurchaseRecord;
import com.evstore.model.Vehicle;
import com.evstore.repository.CartItemRepository;
import com.evstore.repository.CustomerRepository;
import com.evstore.repository.PurchaseRecordRepository;
import com.evstore.repository.VehicleRepository;

@ExtendWith(MockitoExtension.class)
class CheckoutServiceTest {

    @Mock private CartItemRepository cartRepo;
    @Mock private VehicleRepository vehicleRepo;
    @Mock private CustomerRepository customerRepo;
    @Mock private PurchaseRecordRepository purchaseRepo;
    @Mock private LoanCalculatorService loanCalc;

    private CheckoutService checkoutService;

    @BeforeEach
    void setUp() {
        checkoutService = new CheckoutService(cartRepo, vehicleRepo, customerRepo, purchaseRepo, loanCalc);
    }

    //	purchase does not auto mark vehicle as sold; only done by admin
    @Test
    void checkout_doesNotMarkVehicleSold() throws Exception {
        Vehicle car = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0);
        setId(car, 5L);
        CartItem item = new CartItem("session-1", car, new HashMap<>(), new BigDecimal("45000"));

        when(customerRepo.findById(1L)).thenReturn(Optional.of(new Customer()));
        when(cartRepo.findByCartOwner("session-1")).thenReturn(List.of(item));
        when(purchaseRepo.save(any(PurchaseRecord.class))).thenAnswer(i -> i.getArgument(0));
        when(vehicleRepo.findById(5L)).thenReturn(Optional.of(car));

        List<PurchaseRecord> records = checkoutService.checkout(
                1L, "session-1", "FULL", BigDecimal.ZERO, 0, BigDecimal.ZERO);

        assertEquals(1, records.size());
        assertNotEquals(Vehicle.AvailabilityStatus.SOLD, car.getAvailability());
        // held so a second customer cannot buy it before the admin confirms the sale
        assertEquals(Vehicle.AvailabilityStatus.RESERVED, car.getAvailability());
    }

    @Test
    void checkout_rejectsVehicleThatIsNotAvailable() throws Exception {
        Vehicle car = new Vehicle("Tesla", "Model 3", 2025, new BigDecimal("45000"), 0);
        car.setAvailability(Vehicle.AvailabilityStatus.RESERVED);
        setId(car, 5L);
        CartItem item = new CartItem("session-1", car, new HashMap<>(), new BigDecimal("45000"));

        when(customerRepo.findById(1L)).thenReturn(Optional.of(new Customer()));
        when(cartRepo.findByCartOwner("session-1")).thenReturn(List.of(item));

        assertThrows(IllegalStateException.class, () -> checkoutService.checkout(
                1L, "session-1", "FULL", BigDecimal.ZERO, 0, BigDecimal.ZERO));
    }

    private static void setId(Vehicle v, Long id) throws Exception {
        java.lang.reflect.Field f = Vehicle.class.getDeclaredField("id");
        f.setAccessible(true);
        f.set(v, id);
    }
}
