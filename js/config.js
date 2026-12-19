/**
 * Single Source of Truth for Irani Restaurant Shangumugham.
 * Edit restaurant facts, menu items, image paths, and reservation settings here.
 */
export const CONFIG = {
  restaurant: {
    name: "Irani Restaurant Shangumugham",
    wordmark: "IRANI",
    subline: "Shangumugham",
    positioning: "Authentic Irani flavours, Arabian cuisine, coastal dining",
    address:
      "Shangumugham Beach Walking Street, Domestic, Airport Road, Thiruvananthapuram, Kerala 695008",
    addressStructured: {
      streetAddress:
        "Shangumugham Beach Walking Street, Domestic, Airport Road",
      addressLocality: "Thiruvananthapuram",
      addressRegion: "Kerala",
      postalCode: "695008",
      addressCountry: "IN",
    },
    phoneDisplay: "+91 96334 37333",
    phoneHref: "tel:+919633437333",
    whatsappNumber: "919633437333",
    whatsappHref: "https://wa.me/919633437333",
    instagramUrl: "https://www.instagram.com/irani_shangumugham/",
    googleRating: 4.3,
    googleReviewCount: 501,
    averageSpend: "₹200–₹400 per person",
    priceRange: "₹200–₹400",
    /** Editable hours note; listed as open until 1:30 AM. */
    hoursNote: "Open until 1:30 AM",
    /** Empty string falls back to WhatsApp menu request link so CTA is never dead. */
    menuPdfUrl: "",
    mapsDirectionsUrl:
      "https://www.google.com/maps/search/?api=1&query=Irani+Restaurant+Shangumugham+Beach+Walking+Street+Thiruvananthapuram+Kerala+695008",
    mapsEmbedUrl:
      "https://maps.google.com/maps?q=Irani+Restaurant+Shangumugham+Thiruvananthapuram+Kerala+695008&t=&z=15&ie=UTF8&iwloc=&output=embed",
    googleReviewsUrl:
      "https://www.google.com/maps/search/?api=1&query=Irani+Restaurant+Shangumugham+Beach+Walking+Street+Thiruvananthapuram+Kerala+695008",
  },

  /**
   * Reservation request configuration.
   * Note: firstSlot & lastSlot define the online request window only (confirm with owner).
   */
  booking: {
    mode: "whatsapp", // "whatsapp" | "endpoint"
    whatsappNumber: "919633437333",
    endpointUrl: "", // e.g. Formspree / Netlify Forms / custom API endpoint
    maxPartySize: 12,
    advanceDays: 30,
    slotIntervalMinutes: 30,
    firstSlot: "12:00", // CONFIRM WITH OWNER
    lastSlot: "00:30", // derived from listed 1:30 AM close; CONFIRM WITH OWNER
    minLeadMinutes: 60,
    closedDates: [], // Array of "YYYY-MM-DD" strings to block specific dates
  },

  /**
   * Image manifest.
   * To swap in on-site restaurant photography: drop AVIF/WebP/JPEG files into /assets/images/,
   * update `src` (and optional `avif` / `webp` / `mobileSrc`), and verify dimensions.
   */
  images: {
    hero: {
      src: "assets/images/hero-mandi.jpg",
      mobileSrc: "assets/images/hero-mandi-mobile.jpg",
      avif: "",
      webp: "",
      alt: "Traditional Arabian Mandi platter served warm with saffron-tinted rice and roasted chicken",
      width: 1344,
      height: 756,
      focalPoint: "60% 48%",
      type: "restaurant-photo",
    },
    storyMain: {
      src: "assets/images/story-dining.jpg",
      avif: "",
      webp: "",
      alt: "A shared Arabian dining spread with copper rice platters, grilled skewers, and flatbreads",
      width: 864,
      height: 1152,
      focalPoint: "50% 50%",
      type: "restaurant-photo",
    },
    storyAccent: {
      src: "assets/images/story-spices.jpg",
      avif: "",
      webp: "",
      alt: "Whole Arabian spices, saffron threads, cinnamon, and dried black lime on sandstone",
      width: 864,
      height: 1152,
      focalPoint: "50% 50%",
      type: "restaurant-photo",
    },
    reserve: {
      src: "assets/images/reserve-rooftop-dusk.jpg",
      avif: "",
      webp: "",
      alt: "Coastal rooftop tables set with linen and brass lanterns at twilight dusk",
      width: 864,
      height: 1152,
      focalPoint: "50% 55%",
      type: "restaurant-photo",
    },
    location: {
      src: "assets/images/location-coast.jpg",
      avif: "",
      webp: "",
      alt: "Palm-lined coastal stone walkway outside the restaurant at twilight",
      width: 1344,
      height: 756,
      focalPoint: "50% 50%",
      type: "restaurant-photo",
    },
  },

  menu: {
    categories: [
      "All",
      "Arabian Mandi",
      "Alfaham",
      "Grilled Specialities",
      "Biryani",
      "Vegetarian",
      "Beverages",
    ],
    items: [
      {
        id: "al-faham-biryani",
        name: "Al Faham Biryani",
        categories: ["Alfaham", "Biryani"],
        popular: true,
        price: "",
        description:
          "Char-grilled spiced chicken layered over fragrant long-grain rice and warm whole spices.",
        image: {
          src: "assets/images/menu-al-faham-biryani.jpg",
          avif: "",
          webp: "",
          alt: "Al Faham Biryani with char-grilled chicken and fragrant spiced rice",
          width: 1152,
          height: 864,
          focalPoint: "50% 50%",
          type: "restaurant-photo",
        },
      },
      {
        id: "beef-biryani",
        name: "Beef Biryani",
        categories: ["Biryani"],
        popular: true,
        price: "",
        description:
          "Slow-braised beef folded with caramelised onions, aromatic basmati rice, and clarified butter.",
        image: {
          src: "assets/images/menu-beef-biryani.jpg",
          avif: "",
          webp: "",
          alt: "Steaming Beef Biryani garnished with crisp onions and whole spices",
          width: 1152,
          height: 864,
          focalPoint: "50% 50%",
          type: "restaurant-photo",
        },
      },
      {
        id: "mexican-mandi",
        name: "Mexican Mandi",
        categories: ["Arabian Mandi"],
        popular: true,
        price: "",
        description:
          "Smoked long-grain rice steamed under gentle heat with bold chilli-herb marinated roast.",
        image: {
          src: "assets/images/menu-mexican-mandi.jpg",
          avif: "",
          webp: "",
          alt: "Mexican Mandi platter with spiced roast and smoky golden rice",
          width: 1152,
          height: 864,
          focalPoint: "50% 50%",
          type: "restaurant-photo",
        },
      },
      {
        id: "paneer-tikka",
        name: "Paneer Tikka",
        categories: ["Vegetarian", "Grilled Specialities"],
        popular: false,
        price: "",
        description:
          "Charred cottage cheese skewers rested in spiced curd, roasted cumin, and crushed garlic.",
        image: {
          src: "assets/images/menu-paneer-tikka.jpg",
          avif: "",
          webp: "",
          alt: "Charred Paneer Tikka served with roasted peppers and fresh lime",
          width: 1152,
          height: 864,
          focalPoint: "50% 50%",
          type: "restaurant-photo",
        },
      },
      {
        id: "butter-naan",
        name: "Butter Naan",
        categories: ["Vegetarian"],
        popular: false,
        price: "",
        description:
          "Hand-stretched clay-oven flatbread blistered crisp and brushed with warm butter.",
        image: {
          src: "assets/images/menu-butter-naan.jpg",
          avif: "",
          webp: "",
          alt: "Warm Butter Naan with golden blisters stacked on linen",
          width: 1152,
          height: 864,
          focalPoint: "50% 50%",
          type: "restaurant-photo",
        },
      },
      {
        id: "butter-roti",
        name: "Butter Roti",
        categories: ["Vegetarian"],
        popular: false,
        price: "",
        description:
          "Whole-wheat tandoor bread baked light and finished with a thin gloss of butter.",
        image: {
          src: "assets/images/menu-butter-roti.jpg",
          avif: "",
          webp: "",
          alt: "Freshly baked tandoor Butter Roti stacked warm on stoneware",
          width: 420,
          height: 315,
          focalPoint: "50% 50%",
          type: "restaurant-photo",
        },
      },
      {
        id: "egg-soft-noodles",
        name: "Egg Soft Noodles",
        categories: ["Grilled Specialities"],
        popular: false,
        price: "",
        description:
          "Wok-tossed soft noodles folded with scrambled egg, cracked pepper, and crisp greens.",
        image: {
          src: "assets/images/menu-egg-soft-noodles.svg",
          avif: "",
          webp: "",
          alt: "Egg Soft Noodles prepared fresh to order",
          width: 1000,
          height: 750,
          focalPoint: "50% 50%",
          type: "art-directed-placeholder",
        },
      },
      {
        id: "shamam-juice",
        name: "Shamam Juice",
        categories: ["Beverages"],
        popular: false,
        price: "",
        description:
          "Chilled pressed muskmelon blended smooth to cool the palate beside smoky grill plates.",
        image: {
          src: "assets/images/menu-shamam-juice.jpg",
          avif: "",
          webp: "",
          alt: "Fluted crystal glass of chilled Shamam muskmelon juice in sunlight",
          width: 1152,
          height: 864,
          focalPoint: "50% 50%",
          type: "restaurant-photo",
        },
      },
    ],
  },

  specialities: [
    {
      index: "01",
      title: "Authentic Arabian Mandi",
      description:
        "Fragrant basmati rice infused with whole cardamom, black lime, and gentle wood smoke.",
      image: {
        src: "assets/images/hero-mandi.jpg",
        avif: "",
        webp: "",
        alt: "Authentic Arabian Mandi platter with smoky spiced rice",
        width: 1344,
        height: 756,
        focalPoint: "55% 50%",
        type: "restaurant-photo",
      },
    },
    {
      index: "02",
      title: "Smoky Alfaham",
      description:
        "Marinated cuts blistered over glowing charcoal until crisp at the edges and tender within.",
      image: {
        src: "assets/images/menu-al-faham-biryani.jpg",
        avif: "",
        webp: "",
        alt: "Smoky Alfaham chicken plated hot beside glowing charcoal embers",
        width: 1152,
        height: 864,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      index: "03",
      title: "Grilled Fish",
      description:
        "Coastal catch dressed in crushed pepper, curry leaf, and garlic, seared hot over the grill.",
      image: {
        src: "assets/images/spec-grilled-fish.jpg",
        avif: "",
        webp: "",
        alt: "Whole coastal grilled fish charred with curry leaves and roasted garlic",
        width: 1344,
        height: 756,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      index: "04",
      title: "Fresh Seafood",
      description:
        "Coast-side preparations pairing tangy mango curries and crisp coastal spice with the day's catch.",
      image: {
        src: "assets/images/spec-seafood.jpg",
        avif: "",
        webp: "",
        alt: "Tangy Kerala fish mango curry in clay pot beside seared prawns",
        width: 1344,
        height: 756,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      index: "05",
      title: "Beef Specialities",
      description:
        "Slow-cooked cuts layered into spiced rice and flame-finished plates rich with roasted spice.",
      image: {
        src: "assets/images/menu-beef-biryani.jpg",
        avif: "",
        webp: "",
        alt: "Slow-braised beef specialities layered with saffron rice and crisp onions",
        width: 1152,
        height: 864,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
  ],

  experiences: [
    {
      id: "rooftop",
      eyebrow: "Open Air",
      title: "Rooftop seating",
      description:
        "Dine beneath the open evening sky as warm grill smoke rises into the salt-laced coastal breeze.",
      image: {
        src: "assets/images/reserve-rooftop-dusk.jpg",
        avif: "",
        webp: "",
        alt: "Rooftop dining tables overlooking the coastal twilight at Irani Restaurant",
        width: 864,
        height: 1152,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "beachside",
      eyebrow: "Shangumugham",
      title: "Beachside location",
      description:
        "Steps from Shangumugham Beach Walking Street—an unhurried stop after an evening walk by the sea.",
      image: {
        src: "assets/images/location-coast.jpg",
        avif: "",
        webp: "",
        alt: "Coastal breeze along the palm-lined stone promenade near the restaurant",
        width: 1344,
        height: 756,
        focalPoint: "40% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "family",
      eyebrow: "All Ages",
      title: "Family-friendly dining",
      description:
        "Calm, welcoming indoor seating with thoughtful vegetarian dishes alongside mild and spiced classics.",
      image: {
        src: "assets/images/story-dining.jpg",
        avif: "",
        webp: "",
        alt: "Shared family dining spread with rice platters, flatbreads, and dips",
        width: 864,
        height: 1152,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "group",
      eyebrow: "Shared Plates",
      title: "Group dining",
      description:
        "Generous Mandi platters and charcoal grill assortments laid out at the centre for unhurried gatherings.",
      image: {
        src: "assets/images/menu-mexican-mandi.jpg",
        avif: "",
        webp: "",
        alt: "Mandi platter prepared for shared group dining",
        width: 1152,
        height: 864,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "hospitality",
      eyebrow: "Table Care",
      title: "Warm hospitality",
      description:
        "Attentive, unhurried service from the first plate to the last sip—open late until 1:30 AM.",
      image: {
        src: "assets/images/menu-shamam-juice.jpg",
        avif: "",
        webp: "",
        alt: "Fresh chilled beverage served in warm evening sunlight",
        width: 1152,
        height: 864,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
  ],

  gallery: [
    {
      id: "g1",
      category: "Mandi",
      caption: "Aromatic Arabian Mandi served fresh for the table",
      span: "tall",
      image: {
        src: "assets/images/hero-mandi-mobile.jpg",
        avif: "",
        webp: "",
        alt: "Signature Arabian Mandi platter arranged on warm dark stoneware",
        width: 605,
        height: 756,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "g2",
      category: "Alfaham preparation",
      caption: "Charcoal-seared Alfaham lifted straight from the embers",
      span: "wide",
      image: {
        src: "assets/images/menu-al-faham-biryani.jpg",
        avif: "",
        webp: "",
        alt: "Alfaham chicken plated hot beside glowing charcoal embers",
        width: 1152,
        height: 864,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "g3",
      category: "Signature dishes",
      caption: "Whole spices, saffron threads, and warm coastal blends",
      span: "square",
      image: {
        src: "assets/images/story-spices.jpg",
        avif: "",
        webp: "",
        alt: "Close still life of whole cardamom, saffron, cinnamon, and dried lime",
        width: 864,
        height: 1152,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "g4",
      category: "Coastal grill",
      caption: "Fresh coastal fish seared with cracked pepper and curry leaves",
      span: "wide",
      image: {
        src: "assets/images/spec-grilled-fish.jpg",
        avif: "",
        webp: "",
        alt: "Whole coastal grilled fish seared with curry leaves and roasted garlic",
        width: 1344,
        height: 756,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "g5",
      category: "Rooftop",
      caption: "Evening rooftop dining in the sea breeze",
      span: "tall",
      image: {
        src: "assets/images/reserve-rooftop-dusk.jpg",
        avif: "",
        webp: "",
        alt: "Rooftop seating bathed in twilight light near Shangumugham beach",
        width: 864,
        height: 1152,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
    {
      id: "g6",
      category: "Atmosphere",
      caption: "Coastal late-night atmosphere along Shangumugham Beach Walking Street",
      span: "wide",
      image: {
        src: "assets/images/location-coast.jpg",
        avif: "",
        webp: "",
        alt: "Evening coastal walkway and softly lit restaurant exterior",
        width: 1344,
        height: 756,
        focalPoint: "50% 50%",
        type: "restaurant-photo",
      },
    },
  ],

  reviews: [
    "The people give a good service and they will give a very tasty food.",
    "Ordered grilled fish and fish mango curry—both were delicious.",
  ],
};
