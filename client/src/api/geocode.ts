type NominatimResponse = {
  display_name?: string;
  address?: {
    road?: string;
    pedestrian?: string;
    footway?: string;
    neighbourhood?: string;
    suburb?: string;
    house_number?: string;
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
  };
};

export async function reverseGeocode(
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const url =
      "https://nominatim.openstreetmap.org/reverse" +
      `?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=ru`;

    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) return null;

    const data: NominatimResponse = await response.json();
    const a = data.address ?? {};

    const city = a.city ?? a.town ?? a.village ?? a.municipality;
    const street =
      a.road ?? a.pedestrian ?? a.footway ?? a.neighbourhood ?? a.suburb;

    const parts = [city, street, a.house_number].filter(Boolean);

    if (parts.length > 0) return parts.join(", ");

    return data.display_name ?? null;
  } catch {
    return null;
  }
}