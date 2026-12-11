import SwiftUI
import WidgetKit
#if canImport(ActivityKit)
import ActivityKit

@available(iOS 16.2, *)
struct MacraOrderLiveActivityWidget: Widget {
  private let macraPink = Color(red: 1.0, green: 0.169, blue: 0.522)

  var body: some WidgetConfiguration {
    ActivityConfiguration(for: MacraOrderAttributes.self) { context in
      // Lock Screen / Notification Banner Presentation
      VStack(alignment: .leading, spacing: 10) {
        HStack {
          HStack(spacing: 6) {
            Circle()
              .fill(macraPink)
              .frame(width: 10, height: 10)
            Text("macra")
              .font(.headline.weight(.heavy))
              .foregroundColor(macraPink)
          }
          Spacer()
          if let eta = context.state.etaMinutes, eta > 0 {
            Text("~\(eta) min")
              .font(.caption.weight(.bold))
              .padding(.horizontal, 10)
              .padding(.vertical, 4)
              .background(macraPink)
              .foregroundColor(.white)
              .clipShape(Capsule())
          } else {
            Text(context.state.statusLabel)
              .font(.caption.weight(.bold))
              .foregroundColor(macraPink)
          }
        }

        VStack(alignment: .leading, spacing: 2) {
          Text(context.state.statusLabel)
            .font(.subheadline.weight(.bold))
            .foregroundColor(.primary)
          Text(context.state.subtitle)
            .font(.caption)
            .foregroundColor(.secondary)
            .lineLimit(1)
        }

        // Compact 5-Stage Progress Bar
        HStack(spacing: 6) {
          ForEach(0..<5, id: \.self) { idx in
            Capsule()
              .fill(idx <= context.state.stageIndex ? macraPink : Color.gray.opacity(0.25))
              .frame(height: 5)
          }
        }
      }
      .padding(14)
      .activityBackgroundTint(Color(.systemBackground))
      .activitySystemActionForegroundColor(macraPink)
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          HStack(spacing: 6) {
            Image(systemName: "bag.fill")
              .foregroundColor(macraPink)
            Text("macra")
              .font(.caption.weight(.heavy))
              .foregroundColor(macraPink)
          }
        }
        DynamicIslandExpandedRegion(.trailing) {
          if let eta = context.state.etaMinutes, eta > 0 {
            Text("\(eta)m")
              .font(.title3.weight(.heavy))
              .foregroundColor(macraPink)
          } else {
            Image(systemName: "checkmark.circle.fill")
              .foregroundColor(macraPink)
          }
        }
        DynamicIslandExpandedRegion(.center) {
          VStack(alignment: .leading, spacing: 2) {
            Text(context.state.statusLabel)
              .font(.subheadline.weight(.bold))
            Text(context.state.riderName ?? context.attributes.kitchenName)
              .font(.caption2)
              .foregroundColor(.secondary)
          }
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(spacing: 6) {
            HStack(spacing: 4) {
              ForEach(0..<5, id: \.self) { idx in
                Capsule()
                  .fill(idx <= context.state.stageIndex ? macraPink : Color.gray.opacity(0.3))
                  .frame(height: 4)
              }
            }
            HStack {
              Text("#\(context.attributes.orderCode)")
                .font(.caption2.weight(.semibold))
                .foregroundColor(.secondary)
              Spacer()
              if let km = context.state.distanceKm {
                Text(String(format: "%.1f km away", km))
                  .font(.caption2.weight(.semibold))
                  .foregroundColor(macraPink)
              }
            }
          }
        }
      } compactLeading: {
        Image(systemName: context.state.stageIndex == 3 ? "bicycle" : "bag.fill")
          .foregroundColor(macraPink)
      } compactTrailing: {
        if let eta = context.state.etaMinutes, eta > 0 {
          Text("\(eta)m")
            .font(.caption2.weight(.bold))
            .foregroundColor(macraPink)
        } else {
          Text(context.state.stageIndex >= 4 ? "Done" : "Live")
            .font(.caption2.weight(.bold))
            .foregroundColor(macraPink)
        }
      } minimal: {
        Image(systemName: "bag.fill")
          .foregroundColor(macraPink)
      }
      .widgetURL(URL(string: "macra://order-tracking?orderId=\(context.attributes.orderId)"))
    }
  }
}

@main
struct MacraOrderLiveActivityBundle: WidgetBundle {
  var body: some Widget {
    MacraOrderLiveActivityWidget()
  }
}
#endif
