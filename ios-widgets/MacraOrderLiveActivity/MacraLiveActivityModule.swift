import Foundation
import React
#if canImport(ActivityKit)
import ActivityKit
#endif

@objc(MacraLiveActivityModule)
class MacraLiveActivityModule: RCTEventEmitter {
  override func supportedEvents() -> [String]! {
    return ["onLiveActivityPushToken"]
  }

  @objc static override func requiresMainQueueSetup() -> Bool {
    return false
  }

  @objc
  func isSupported(
    _ resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    #if canImport(ActivityKit)
    if #available(iOS 16.2, *) {
      resolve(ActivityAuthorizationInfo().areActivitiesEnabled)
      return
    }
    #endif
    resolve(false)
  }

  @objc
  func startOrderActivity(
    _ params: NSDictionary,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    #if canImport(ActivityKit)
    if #available(iOS 16.2, *) {
      guard ActivityAuthorizationInfo().areActivitiesEnabled else {
        resolve(["started": false, "reason": "LIVE_ACTIVITIES_DISABLED"])
        return
      }
      let orderId = params["orderId"] as? String ?? ""
      let orderCode = params["orderCode"] as? String ?? orderId
      let kitchenName = params["kitchenName"] as? String ?? "Macra Kitchen"
      let state = MacraOrderAttributes.ContentState(
        status: params["status"] as? String ?? "CONFIRMED",
        stageIndex: params["stageIndex"] as? Int ?? 0,
        statusLabel: params["statusLabel"] as? String ?? "Order Confirmed",
        subtitle: params["subtitle"] as? String ?? kitchenName,
        etaMinutes: params["etaMinutes"] as? Int,
        distanceKm: params["distanceKm"] as? Double,
        riderName: params["riderName"] as? String
      )
      do {
        let attributes = MacraOrderAttributes(orderId: orderId, orderCode: orderCode, kitchenName: kitchenName)
        let activity = try Activity<MacraOrderAttributes>.request(
          attributes: attributes,
          content: .init(state: state, staleDate: nil),
          pushType: .token
        )
        Task {
          for await tokenData in activity.pushTokenUpdates {
            let token = tokenData.map { String(format: "%02x", $0) }.joined()
            self.sendEvent(withName: "onLiveActivityPushToken", body: [
              "orderId": orderId,
              "activityId": activity.id,
              "pushToken": token
            ])
          }
        }
        resolve(["started": true, "activityId": activity.id])
        return
      } catch {
        reject("LIVE_ACTIVITY_START_ERROR", error.localizedDescription, error)
        return
      }
    }
    #endif
    resolve(["started": false, "reason": "UNSUPPORTED_IOS_VERSION"])
  }

  @objc
  func updateOrderActivity(
    _ params: NSDictionary,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    #if canImport(ActivityKit)
    if #available(iOS 16.2, *) {
      let orderId = params["orderId"] as? String ?? ""
      let state = MacraOrderAttributes.ContentState(
        status: params["status"] as? String ?? "PREPARING",
        stageIndex: params["stageIndex"] as? Int ?? 1,
        statusLabel: params["statusLabel"] as? String ?? "Preparing Your Order",
        subtitle: params["subtitle"] as? String ?? "Macra Kitchen",
        etaMinutes: params["etaMinutes"] as? Int,
        distanceKm: params["distanceKm"] as? Double,
        riderName: params["riderName"] as? String
      )
      Task {
        for activity in Activity<MacraOrderAttributes>.activities where activity.attributes.orderId == orderId {
          await activity.update(.init(state: state, staleDate: nil))
        }
        resolve(true)
      }
      return
    }
    #endif
    resolve(false)
  }

  @objc
  func endOrderActivity(
    _ orderId: String,
    resolver resolve: @escaping RCTPromiseResolveBlock,
    rejecter reject: @escaping RCTPromiseRejectBlock
  ) {
    #if canImport(ActivityKit)
    if #available(iOS 16.2, *) {
      Task {
        for activity in Activity<MacraOrderAttributes>.activities where activity.attributes.orderId == orderId {
          await activity.end(nil, dismissalPolicy: .default)
        }
        resolve(true)
      }
      return
    }
    #endif
    resolve(false)
  }
}
