export const nadiEbookOffer = Object.freeze({
  id: 'nadi_ebook_2026',
  title: 'အဆင့်မြင့်နဒီနက္ခတ်ဗေဒင်',
  price: 10000,
  endsAt: Date.parse('2027-01-01T00:00:00+06:30'),
});

export const isNadiEbookOfferOpen = (now = Date.now()) => now < nadiEbookOffer.endsAt;
