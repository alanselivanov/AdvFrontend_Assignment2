import type { Alert } from "./types";

export function describeEvidence(alert: Alert) {
  switch (alert.category) {
    case "High connection frequency":
      return {
        observation: `${alert.connections} prior connections in 60 seconds.`,

        interpretation:
          "Repeated connection activity is a candidate behavioral indicator requiring comparison with the source baseline.",
      };

    case "Destination diversity":
      return {
        observation: `${alert.uniqueDestinations} distinct destinations in 60 seconds.`,

        interpretation:
          "Destination diversity can support investigation of unusual source behavior when evaluated against its normal activity.",
      };

    case "Unusual transfer volume":
      return {
        observation: `${alert.bytes.toLocaleString()} transferred bytes in this flow record.`,

        interpretation:
          "Transfer volume requires a normal traffic profile before an unusual-volume interpretation can be validated.",
      };

    default:
      return {
        observation:
          "Packet timing measurements are not included in this fixture.",

        interpretation:
          "The illustrative timing category requires packet-interval evidence from the original logs before validation.",
      };
  }
}
