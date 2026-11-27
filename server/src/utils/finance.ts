import { num, round2 } from './serialize'

type DecimalLike = { toNumber(): number } | number | null | undefined

type TripMoney = {
  fareAmount: DecimalLike
  tipAmount: DecimalLike
  tollAmount: DecimalLike
  parkingAmount: DecimalLike
  otherCharges: DecimalLike
  discount: DecimalLike
  driverFee: DecimalLike
}

export function tripGross(trip: TripMoney): number {
  return round2(
    num(trip.fareAmount) +
      num(trip.tipAmount) +
      num(trip.tollAmount) +
      num(trip.parkingAmount) +
      num(trip.otherCharges) -
      num(trip.discount),
  )
}

export function tripNet(trip: TripMoney): number {
  return round2(tripGross(trip) - num(trip.driverFee))
}

export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return current === 0 ? 0 : null
  return round2(((current - previous) / Math.abs(previous)) * 100)
}
