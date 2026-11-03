# Automatic Kitchen Allocation Logic — Macra Food

## 1. Algorithmic Principles
1. Macra operates a dark-kitchen network; customers do not pick kitchens.
2. Given delivery point $P = (\text{lat}_p, \text{lng}_p)$:
   $$\text{Distance}(P, K_i) = 2R \arcsin \left(\sqrt{\sin^2\left(\frac{\Delta \phi}{2}\right) + \cos \phi_p \cos \phi_i \sin^2\left(\frac{\Delta \lambda}{2}\right)}\right)$$
3. Filter candidate kitchens where:
   - $K_i.\text{isOpen} = \text{true}$
   - $\text{Distance}(P, K_i) \le K_i.\text{deliveryRadiusKm}$
4. Select $K^* = \arg\min_{K_i} \text{Distance}(P, K_i)$.
5. If no kitchen matches, trigger `/delivery-unavailable`.
