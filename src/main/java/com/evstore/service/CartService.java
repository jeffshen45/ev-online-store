package com.evstore.service;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import com.evstore.model.CartItem;
import com.evstore.model.Vehicle;
import com.evstore.model.VehicleOption;
import com.evstore.repository.CartItemRepository;
import com.evstore.repository.VehicleOptionRepository;
import com.evstore.repository.VehicleRepository;

@Service
public class CartService {

    private final CartItemRepository cartRepo;
    private final VehicleRepository vehicleRepo;
    private final VehicleOptionRepository optionRepo;

    public CartService(CartItemRepository cartRepo, VehicleRepository vehicleRepo,
                       VehicleOptionRepository optionRepo) {
        this.cartRepo = cartRepo;
        this.vehicleRepo = vehicleRepo;
        this.optionRepo = optionRepo;
    }

    public List<VehicleOption> getOptions(Vehicle vehicle) {
        return optionRepo.findByVehicle(vehicle);
    }

    public CartItem addToCart(String cartOwner, Long vehicleId, Map<String, String> choices) {
        Vehicle vehicle = vehicleRepo.findById(vehicleId)
                .orElseThrow(() -> new IllegalArgumentException("Vehicle not found: " + vehicleId));
        if (vehicle.getAvailability() != Vehicle.AvailabilityStatus.AVAILABLE) {
            throw new IllegalArgumentException(
                    "This vehicle is not currently available for purchase."
            );
        }
        BigDecimal price = vehicle.getPrice();
        for (Map.Entry<String, String> c : choices.entrySet()) {
            VehicleOption option = optionRepo
                    .findByVehicleAndCategoryAndName(vehicle, c.getKey(), c.getValue())
                    .orElseThrow(() -> new IllegalArgumentException(
                            "Invalid option: " + c.getKey() + " = " + c.getValue()));
            price = price.add(option.getPriceDelta());
        }
        return cartRepo.save(new CartItem(cartOwner, vehicle, choices, price));
    }

    public List<CartItem> getCart(String cartOwner) {
        return cartRepo.findByCartOwner(cartOwner);
    }

    public BigDecimal cartTotal(String cartOwner) {
        return getCart(cartOwner).stream()
                .map(CartItem::getUnitPrice)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    public void remove(String cartOwner, Long itemId) {
        cartRepo.findById(itemId)
                .filter(item -> item.getCartOwner().equals(cartOwner))
                .ifPresent(cartRepo::delete);
    }
}