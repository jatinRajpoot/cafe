package com.sudhacafe.repository;

import com.sudhacafe.model.CafeOrder;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CafeOrderRepository extends JpaRepository<CafeOrder, Long> {
    List<CafeOrder> findAllByOrderByCreatedAtDesc();
    List<CafeOrder> findByStatusIgnoreCaseOrderByCreatedAtDesc(String status);
    Optional<CafeOrder> findByOrderNumberIgnoreCase(String orderNumber);
}
