// Sample services used by `npm run seed`.
// Names/prices match what Booking and My Appointments already use.
// Image paths are relative to the site root (the frontend serves /assets/images).
module.exports = [
    { name: 'Pet Grooming', category: 'Grooming', price: 450, duration: 90, image: 'assets/images/svc1.jpg', featured: true,
      description: 'A full grooming session: brushing, de-tangling, bath, blow-dry and a neat finish for dogs and cats of every coat type.' },
    { name: 'Bathing', category: 'Bathing', price: 300, duration: 60, image: 'assets/images/svc2.jpg', featured: true,
      description: 'A relaxing warm bath with pet-safe shampoo, a gentle rinse and a fluffy towel dry that leaves the coat clean and soft.' },
    { name: 'Hair Trimming', category: 'Trimming', price: 280, duration: 60, image: 'assets/images/svc3.jpg', featured: true,
      description: 'A careful trim for the body, face and paws, shaped to your pet\'s breed and the length you prefer.' },
    { name: 'Nail Care', category: 'Nail Care', price: 120, duration: 20, image: 'assets/images/svc4.jpg', featured: true,
      description: 'Gentle nail clipping and filing, with the paw pads checked so every step stays comfortable and calm.' },
    { name: 'Ear Cleaning', category: 'Health Care', price: 90, duration: 20, image: 'assets/images/guide-ear.jpg',
      description: 'Safe cleaning of the outer ear to remove wax and dirt, with a quick check for redness or signs of infection.' },
    { name: 'Teeth Care', category: 'Health Care', price: 150, duration: 30, image: 'assets/images/guide-dental.jpg',
      description: 'Tooth brushing and a plaque check that keeps your pet\'s breath fresh and helps protect their gums.' },
    { name: 'Flea Treatment', category: 'Health Care', price: 200, duration: 45, image: 'assets/images/art-flea.svg',
      description: 'A pet-safe flea and tick bath with a thorough comb-out and advice on keeping them away at home.' },
    { name: 'Spa Massage', category: 'Spa', price: 350, duration: 60, image: 'assets/images/dog-bath.jpg',
      description: 'A calming massage with a warm aromatherapy bath, ideal for anxious, older or very active pets.' },
    { name: 'Cat Grooming', category: 'Grooming', price: 400, duration: 75, image: 'assets/images/cat-light.jpg',
      description: 'Grooming made for cats: quiet handling, gentle brushing, a mat-free coat and a low-stress bath.' },
    { name: 'Puppy First Groom', category: 'Grooming', price: 250, duration: 45, image: 'assets/images/svc2.jpg',
      description: 'A short, gentle first visit that introduces puppies and kittens to the dryer, brush and bath.' },
    { name: 'De-shedding Treatment', category: 'Bathing', price: 380, duration: 75, image: 'assets/images/svc1.jpg',
      description: 'A deep bath and brush-out that removes loose undercoat and cuts shedding around your home.' },
    { name: 'Paw Pad Care', category: 'Nail Care', price: 100, duration: 20, image: 'assets/images/svc4.jpg',
      description: 'Paw pad trimming and moisturising balm to soothe dry or cracked pads, plus a nail tidy-up.' }
];
