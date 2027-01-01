/** The wishes of the Wish-Twister. The first answer closes the gap, the game mixes them. */
export const wishes = {
  cake: { wish: 'I want a bigger cake', got: 'As big as a house!', answers: ['for 12 people', 'please, please', 'a really good one'] },
  flowers: { wish: 'I want flowers like last year', got: 'One flower.', answers: ['here is a photo of them', 'you know what I mean', 'the most beautiful ones'] },
  ben: { wish: 'I want something good for Ben', got: 'Nuts for everybody!', answers: ['here is Mia\'s letter', 'something that he likes', 'you are a star cook'] },
  speech: { wish: 'Make the speech better', got: 'Three hours long!', answers: ['one minute, no joke', 'make it even better', 'as good as you can'] },
  card: { wish: 'I want a birthday card', got: 'Dear Sir or Madam …', answers: ['for Rosa, she drove our train', 'it is very important', 'write it with feeling'] },
  light: { wish: 'I want beautiful light', got: 'The sun!', answers: ['20 small lanterns in the tree', 'you are a light artist', 'I will pay you 200 dollars'] },
};
export type WishId = keyof typeof wishes;
