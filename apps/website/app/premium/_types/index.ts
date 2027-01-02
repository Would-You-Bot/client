export type PricingData = {
  price: { monthly: number; yearly: number };
  premium: {
    [key: string]: boolean;
  };
};
