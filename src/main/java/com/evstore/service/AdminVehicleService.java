package com.evstore.service;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.evstore.dto.AddStockRequest;
import com.evstore.dto.VehicleStockUpdateRequest;
import com.evstore.dto.VehicleTypeRequest;
import com.evstore.dto.VehicleTypeResponse;
import com.evstore.model.Vehicle;
import com.evstore.model.VehicleOption;
import com.evstore.model.VehicleType;

import com.evstore.repository.CartItemRepository;
import com.evstore.repository.VehicleOptionRepository;
import com.evstore.repository.VehicleRepository;
import com.evstore.repository.VehicleReviewRepository;
import com.evstore.repository.VehicleTypeRepository;


@Service
public class AdminVehicleService {

    private static final int MAX_STOCK_PER_REQUEST = 50;
	
    private final VehicleRepository vehicleRepo;
    private final VehicleTypeRepository typeRepo;
    private final VehicleOptionRepository optionRepo;
    private final CartItemRepository cartRepo;
    private final VehicleReviewRepository reviewRepo;

    // constructor injection for vehicle repository
    public AdminVehicleService(VehicleRepository vehicleRepo,
            VehicleTypeRepository typeRepo,
            VehicleOptionRepository optionRepo,
            CartItemRepository cartRepo,
            VehicleReviewRepository reviewRepo) {
	this.vehicleRepo = vehicleRepo;
	this.typeRepo = typeRepo;
	this.optionRepo = optionRepo;
	this.cartRepo = cartRepo;
	this.reviewRepo = reviewRepo;
    }


    // fetch all cars for the admin inventory table
    public List<Vehicle> getAllVehicles() {
        return vehicleRepo.findAll();
    }

    // find single vehicle by id
    public Optional<Vehicle> getVehicleById(Long id) {
        return vehicleRepo.findById(id);
    }

    public List<VehicleTypeResponse> listVehicleTypes() {
        List<VehicleTypeResponse> result = new ArrayList<>();
        for (VehicleType t : typeRepo.findAll()) {
            result.add(new VehicleTypeResponse(t,
                    vehicleRepo.countByVehicleTypeIdAndAvailability(t.getId(), Vehicle.AvailabilityStatus.AVAILABLE),
                    vehicleRepo.countByVehicleTypeIdAndAvailability(t.getId(), Vehicle.AvailabilityStatus.RESERVED),
                    vehicleRepo.countByVehicleTypeIdAndAvailability(t.getId(), Vehicle.AvailabilityStatus.SOLD)));
        }
        return result;
    }
    
 // add new vehicle type to catalog
    @Transactional
    public VehicleType addVehicleType(VehicleTypeRequest req) {
        if (req == null || isBlank(req.getMake())) {
            throw new IllegalArgumentException("Make cannot be empty");
        }
        if (isBlank(req.getModel())) {
            throw new IllegalArgumentException("Model cannot be empty");
        }
        Vehicle.FuelType fuel = parseEnum(Vehicle.FuelType.class, req.getFuelType(), "fuel type");
        Vehicle.Transmission transmission = parseEnum(Vehicle.Transmission.class, req.getTransmission(), "transmission");

        if (req.getHorsepower() != null && req.getHorsepower() <= 0) {
            throw new IllegalArgumentException("Horsepower must be greater than 0");
        }
        if (req.getSeatingCapacity() != null && req.getSeatingCapacity() <= 0) {
            throw new IllegalArgumentException("Seating capacity must be greater than 0");
        }
        if (req.getBasePrice() != null && req.getBasePrice().signum() <= 0) {
            throw new IllegalArgumentException("Base price must be greater than 0");
        }

        String make = req.getMake().trim();
        String model = req.getModel().trim();
        if (typeRepo.existsByMakeIgnoreCaseAndModelIgnoreCase(make, model)) {
            throw new IllegalArgumentException("Vehicle type already exists: " + make + " " + model);
        }

        return typeRepo.save(new VehicleType(make, model, fuel, transmission,
                req.getHorsepower(), req.getSeatingCapacity(), req.getBasePrice()));
    }
    
    //	also removes car stock on delete
    @Transactional
    public void removeVehicleType(Long typeId) {
        VehicleType type = typeRepo.findById(typeId)
                .orElseThrow(() -> new IllegalArgumentException("Vehicle type not found with id: " + typeId));

        // a reserved car has already been paid for and is waiting for the admin to confirm the sale
        long reserved = vehicleRepo.countByVehicleTypeIdAndAvailability(typeId, Vehicle.AvailabilityStatus.RESERVED);
        if (reserved > 0) {
            throw new IllegalArgumentException("Cannot remove " + type.getMake() + " " + type.getModel()
                    + ": " + reserved + " reserved vehicle(s) are awaiting sale confirmation. "
                    + "Mark them as sold or available first.");
        }

        for (Vehicle v : vehicleRepo.findByVehicleTypeId(typeId)) {
            deleteVehicleAndDependents(v.getId());
        }
        typeRepo.deleteById(typeId);
    }
    
    //	add stock of cars to existing type; init AVAILABLE
    @Transactional
    public List<Vehicle> addStock(Long typeId, AddStockRequest req) {
        VehicleType type = typeRepo.findById(typeId)
                .orElseThrow(() -> new IllegalArgumentException("Vehicle type not found with id: " + typeId));
        if (req == null) {
            throw new IllegalArgumentException("Stock details are required");
        }

        int quantity = req.getQuantity() != null ? req.getQuantity() : 1;
        if (quantity < 1 || quantity > MAX_STOCK_PER_REQUEST) {
            throw new IllegalArgumentException("Quantity must be between 1 and " + MAX_STOCK_PER_REQUEST);
        }
        if (req.getModelYear() == null || req.getModelYear() < 1900 || req.getModelYear() > 2100) {
            throw new IllegalArgumentException("Model year must be between 1900 and 2100");
        }
        BigDecimal price = req.getPrice() != null ? req.getPrice() : type.getBasePrice();
        if (price == null || price.signum() <= 0) {
            throw new IllegalArgumentException("Price must be greater than 0");
        }
        int mileage = req.getMileage() != null ? req.getMileage() : 0;
        if (mileage < 0) {
            throw new IllegalArgumentException("Mileage cannot be negative");
        }
        if (isBlank(req.getColour())) {
            throw new IllegalArgumentException("Colour cannot be empty");
        }
        Vehicle.Condition condition = isBlank(req.getCondition())
                ? Vehicle.Condition.FACTORY_NEW
                : parseEnum(Vehicle.Condition.class, req.getCondition(), "condition");

        List<Vehicle> created = new ArrayList<>();
        for (int i = 0; i < quantity; i++) {
            Vehicle v = new Vehicle(type.getMake(), type.getModel(), req.getModelYear(), price, mileage,
                    condition, type.getTransmission(), type.getFuelType(), req.getColour().trim(),
                    type.getHorsepower(), type.getSeatingCapacity(), Vehicle.AvailabilityStatus.AVAILABLE);
            v.setVehicleTypeId(type.getId());
            Vehicle saved = vehicleRepo.save(v);
            createDefaultOptions(saved);
            created.add(saved);
        }
        return created;
    }
    
    //	give type to cars with no type 
    @Transactional
    public int backfillVehicleTypes() {
        int updated = 0;
        for (Vehicle v : vehicleRepo.findByVehicleTypeIdIsNull()) {
            if (isBlank(v.getMake()) || isBlank(v.getModel())) {
                continue;
            }
            v.setVehicleTypeId(findOrCreateType(v).getId());
            vehicleRepo.save(v);
            updated++;
        }
        return updated;
    }

    
    // add new vehicle into stock
    @Transactional
    public Vehicle addVehicle(Vehicle vehicle) {
        if (vehicle.getMake() == null || vehicle.getMake().trim().isEmpty()) {
            throw new IllegalArgumentException("Make cannot be empty");
        }
        
        
        if (vehicle.getModel() == null || vehicle.getModel().trim().isEmpty()) {
            throw new IllegalArgumentException("Model cannot be empty");
        }
        if (vehicle.getPrice() == null) {
            throw new IllegalArgumentException("Price is required");
        }
        
        
        // deffault status to available if not set
        if (vehicle.getAvailability() == null) {
            vehicle.setAvailability(Vehicle.AvailabilityStatus.AVAILABLE);
        }
        
        // link it to its make/model type (created if new) so it shows in the type's stock
        // counts and is removed together with the type
        if (vehicle.getVehicleTypeId() == null) {
            vehicle.setVehicleTypeId(findOrCreateType(vehicle).getId());
        }

        Vehicle saved = vehicleRepo.save(vehicle);
        createDefaultOptions(saved);
        return saved;
    }

    // update price, mileage or status for stock management
    //	can be used to change car to sold
    @Transactional
    public Vehicle updateVehicleStock(Long id, VehicleStockUpdateRequest req) {
        Vehicle car = vehicleRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Vehicle not found with id: " + id));

        if (req.getPrice() != null && req.getPrice().signum() <= 0) {
            throw new IllegalArgumentException("Price must be greater than 0");
        }
        if (req.getMileage() != null && req.getMileage() < 0) {
            throw new IllegalArgumentException("Mileage cannot be negative");
        }

        if (req.getPrice() != null) {
            car.setPrice(req.getPrice());
        }

        if (req.getMileage() != null) {
            car.setMileage(req.getMileage());
        }

        if (req.getAvailability() != null && !req.getAvailability().trim().isEmpty()) {
            try {
                car.setAvailability(Vehicle.AvailabilityStatus.valueOf(req.getAvailability().trim().toUpperCase()));
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Invalid status: " + req.getAvailability());
            }
        }

        return vehicleRepo.save(car);
    }
    
    
    // remove vehicle from inventory
    @Transactional
    public void deleteVehicle(Long id) {
        Vehicle car = vehicleRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Cannot delete, vehicle id not found: " + id));

        // same protection as removing a vehicle type: a reserved car is already paid for
        if (car.getAvailability() == Vehicle.AvailabilityStatus.RESERVED) {
            throw new IllegalArgumentException("Cannot delete vehicle " + id
                    + ": it is reserved and awaiting sale confirmation. Mark it as sold or available first.");
        }

        deleteVehicleAndDependents(id);
    }
    
    //	util
    private void deleteVehicleAndDependents(Long vehicleId) {
        optionRepo.deleteByVehicle_Id(vehicleId);
        cartRepo.deleteByVehicle_Id(vehicleId);
        reviewRepo.deleteByVehicle_Id(vehicleId);
        vehicleRepo.deleteById(vehicleId);
    }

    // same customizations used in sample data
    private void createDefaultOptions(Vehicle v) {
        optionRepo.save(new VehicleOption(v, "Colour", "White", BigDecimal.ZERO));
        optionRepo.save(new VehicleOption(v, "Colour", "Blue", new BigDecimal("500")));
        optionRepo.save(new VehicleOption(v, "Wheels", "19 inch", BigDecimal.ZERO));
        optionRepo.save(new VehicleOption(v, "Wheels", "20 inch", new BigDecimal("1200")));
    }

    // reuse the type with the same make and model, or create it from the vehicle's details
    private VehicleType findOrCreateType(Vehicle v) {
        String make = v.getMake().trim();
        String model = v.getModel().trim();
        return typeRepo.findByMakeIgnoreCaseAndModelIgnoreCase(make, model)
                .orElseGet(() -> typeRepo.save(new VehicleType(make, model, v.getFuelType(),
                        v.getTransmission(), v.getHorsepower(), v.getSeatingCapacity(), v.getPrice())));
    }

    private static boolean isBlank(String s) {
        return s == null || s.trim().isEmpty();
    }

    private static <E extends Enum<E>> E parseEnum(Class<E> type, String value, String label) {
        if (isBlank(value)) {
            throw new IllegalArgumentException("Please choose a " + label);
        }
        try {
            return Enum.valueOf(type, value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Invalid " + label + ": " + value);
        }
    }

}
