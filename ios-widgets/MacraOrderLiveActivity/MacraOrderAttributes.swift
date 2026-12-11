import Foundation
#if canImport(ActivityKit)
import ActivityKit

@available(iOS 16.2, *)
public struct MacraOrderAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    public var status: String
    public var stageIndex: Int
    public var statusLabel: String
    public var subtitle: String
    public var etaMinutes: Int?
    public var distanceKm: Double?
    public var riderName: String?
    public var updatedAtTimestamp: Int

    public init(
      status: String,
      stageIndex: Int,
      statusLabel: String,
      subtitle: String,
      etaMinutes: Int? = nil,
      distanceKm: Double? = nil,
      riderName: String? = nil,
      updatedAtTimestamp: Int = Int(Date().timeIntervalSince1970)
    ) {
      self.status = status
      self.stageIndex = stageIndex
      self.statusLabel = statusLabel
      self.subtitle = subtitle
      self.etaMinutes = etaMinutes
      self.distanceKm = distanceKm
      self.riderName = riderName
      self.updatedAtTimestamp = updatedAtTimestamp
    }
  }

  public var orderId: String
  public var orderCode: String
  public var kitchenName: String

  public init(orderId: String, orderCode: String, kitchenName: String) {
    self.orderId = orderId
    self.orderCode = orderCode
    self.kitchenName = kitchenName
  }
}
#endif
