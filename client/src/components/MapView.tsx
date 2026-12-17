import { useEffect, useRef } from "react";
import * as L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./MapView.css";

type Props = {
  center: [number, number];
  zoom?: number;
  marker?: [number, number] | null;
  pickable?: boolean;
  onPick?: (lat: number, lng: number) => void;
};

const pinIcon = L.divIcon({
  className: "im-map-pin",
  html: "<span></span>",
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

export function MapView({
  center,
  zoom = 15,
  marker = null,
  pickable = false,
  onPick,
}: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPickRef = useRef(onPick);

  useEffect(() => {
    onPickRef.current = onPick;
  });

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center,
      zoom,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);

    if (pickable) {
      map.on("click", (event: L.LeafletMouseEvent) => {
        onPickRef.current?.(event.latlng.lat, event.latlng.lng);
      });
    }

    mapRef.current = map;
    setTimeout(() => map.invalidateSize(), 0);

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // карта создаётся один раз
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const lat = marker?.[0];
  const lng = marker?.[1];

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (lat === undefined || lng === undefined) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      markerRef.current = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
    }

    map.setView([lat, lng], Math.max(map.getZoom(), 16));
  }, [lat, lng]);

  return (
    <div className={`im-map ${pickable ? "im-map-pick" : ""}`}>
      <div ref={containerRef} className="im-map-canvas" />
    </div>
  );
}