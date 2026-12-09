import React from "react";
import CatSprite from "./CatSprite";

export const SPRITE_COSTUMES = [
  { id: "cat", name: "Cat", width: 95, height: 100 },
  { id: "robot", name: "Robot", width: 84, height: 92 },
  { id: "rocket", name: "Rocket", width: 84, height: 92 },
  { id: "star", name: "Star", width: 84, height: 84 },
  { id: "ball", name: "Ball", width: 76, height: 76 },
];

export function RobotSprite() {
  return (
    <svg width="84" height="92" viewBox="0 0 84 92" xmlns="http://www.w3.org/2000/svg">
      <line x1="42" y1="6" x2="42" y2="18" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="42" cy="6" r="4" fill="#EF4444" stroke="#1E293B" strokeWidth="2" />
      <rect x="20" y="18" width="44" height="30" rx="8" fill="#60A5FA" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="33" cy="31" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
      <circle cx="51" cy="31" r="4.5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="1.5" />
      <circle cx="34" cy="31" r="2" fill="#1E293B" />
      <circle cx="52" cy="31" r="2" fill="#1E293B" />
      <rect x="33" y="40" width="18" height="4" rx="2" fill="#1E293B" />
      <rect x="18" y="51" width="48" height="28" rx="6" fill="#3B82F6" stroke="#1E293B" strokeWidth="2.5" />
      <rect x="30" y="57" width="24" height="14" rx="3" fill="#DBEAFE" stroke="#1E293B" strokeWidth="1.5" />
      <circle cx="37" cy="64" r="2.5" fill="#10B981" />
      <circle cx="47" cy="64" r="2.5" fill="#F59E0B" />
      <rect x="8" y="54" width="10" height="18" rx="4" fill="#93C5FD" stroke="#1E293B" strokeWidth="2" />
      <rect x="66" y="54" width="10" height="18" rx="4" fill="#93C5FD" stroke="#1E293B" strokeWidth="2" />
      <rect x="26" y="79" width="10" height="10" rx="3" fill="#64748B" stroke="#1E293B" strokeWidth="2" />
      <rect x="48" y="79" width="10" height="10" rx="3" fill="#64748B" stroke="#1E293B" strokeWidth="2" />
    </svg>
  );
}

export function RocketSprite() {
  return (
    <svg width="84" height="92" viewBox="0 0 84 92" xmlns="http://www.w3.org/2000/svg">
      <path d="M22 36 L10 22 L28 28 Z" fill="#EF4444" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 56 L10 70 L28 64 Z" fill="#EF4444" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
      <path d="M10 46 L2 40 L6 46 L2 52 Z" fill="#F59E0B" stroke="#D97706" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M22 32 C38 22, 62 24, 78 46 C62 68, 38 70, 22 60 Z" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2.5" />
      <path d="M62 32 C69 36, 74 41, 78 46 C74 51, 69 56, 62 60 C65 51, 65 41, 62 32 Z" fill="#EF4444" stroke="#1E293B" strokeWidth="2" />
      <circle cx="44" cy="46" r="9" fill="#38BDF8" stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="42" cy="44" r="3" fill="#E0F2FE" />
    </svg>
  );
}

export function StarSprite() {
  return (
    <svg width="84" height="84" viewBox="0 0 84 84" xmlns="http://www.w3.org/2000/svg">
      <polygon
        points="42,6 52,29 77,31 58,48 64,73 42,59 20,73 26,48 7,31 32,29"
        fill="#FBBF24"
        stroke="#1E293B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <circle cx="35" cy="40" r="3" fill="#1E293B" />
      <circle cx="49" cy="40" r="3" fill="#1E293B" />
      <path d="M36 48 Q42 54 48 48" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function BallSprite() {
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" xmlns="http://www.w3.org/2000/svg">
      <circle cx="38" cy="38" r="32" fill="#10B981" stroke="#1E293B" strokeWidth="2.5" />
      <path d="M14 24 Q38 38 14 52" fill="none" stroke="#ECFDF5" strokeWidth="3" strokeLinecap="round" />
      <path d="M62 24 Q38 38 62 52" fill="none" stroke="#ECFDF5" strokeWidth="3" strokeLinecap="round" />
      <circle cx="48" cy="26" r="6" fill="#A7F3D0" opacity="0.7" />
    </svg>
  );
}

export function SpriteGraphic({ costumeId }) {
  switch (costumeId) {
    case "robot":
      return <RobotSprite />;
    case "rocket":
      return <RocketSprite />;
    case "star":
      return <StarSprite />;
    case "ball":
      return <BallSprite />;
    case "cat":
    default:
      return <CatSprite />;
  }
}

export function getCostumeDimensions(costumeId) {
  return (
    SPRITE_COSTUMES.find((c) => c.id === costumeId) || {
      id: "cat",
      name: "Cat",
      width: 95,
      height: 100,
    }
  );
}
