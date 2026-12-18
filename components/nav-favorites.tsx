"use client";

interface NavFavoritesProps {
  favorites: Array<{ name: string; url: string; emoji?: string }>;
}

export function NavFavorites({ favorites }: NavFavoritesProps) {
  void favorites;
  return null;
}
