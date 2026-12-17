export interface Service {
  id: number;
  name: string;
  durationMinutes: number;
  price: number;
}

export interface Booking {
  id: number;
  serviceId: number;
  userId: number;
  serviceName: string;
  customerName: string;
  startTime: string;
}