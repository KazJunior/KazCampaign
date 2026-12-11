import React from 'react';
import {
  Shield,
  Swords,
  HeartPulse,
  Footprints,
  Target,
  Sparkles,
  Skull,
  BookOpen,
  Flame,
  Music,
  Snowflake,
  Sun,
  Crosshair,
  TreePine,
  Wind,
  Zap,
  PawPrint,
  FlaskConical,
  Clock,
  Wrench,
  Bomb,
} from 'lucide-react';

export function getClassIcon(avatarKey: string, size = 20): React.ReactNode {
  switch (avatarKey) {
    case 'dragonoid':
    case 'warrior':
      return <Shield size={size} />;
    case 'archer':
      return <Target size={size} />;
    case 'mage':
      return <Flame size={size} />;
    case 'cleric':
      return <HeartPulse size={size} />;
    case 'assassin':
      return <Footprints size={size} />;
    case 'arcane_knight':
      return <Swords size={size} />;
    case 'necromancer':
      return <Skull size={size} />;
    case 'druid':
    case 'engineer':
      return <TreePine size={size} />;
    case 'rune_mage':
      return <BookOpen size={size} />;
    case 'berserker':
      return <Flame size={size} />;
    case 'void_executioner':
      return <Swords size={size} />;
    case 'paladin':
      return <Sun size={size} />;
    case 'lancer':
      return <Crosshair size={size} />;
    case 'bard':
      return <Music size={size} />;
    case 'ice_mage':
      return <Snowflake size={size} />;
    case 'sniper':
      return <Crosshair size={size} />;
    case 'electric_mage':
      return <Zap size={size} />;
    case 'wind_mage':
      return <Wind size={size} />;
    case 'cartomante':
      return <Sparkles size={size} />;
    case 'ceifador':
      return <Skull size={size} />;
    case 'invocador':
      return <PawPrint size={size} />;
    case 'alquimista':
      return <FlaskConical size={size} />;
    case 'dancarina_tempo':
      return <Clock size={size} />;
    case 'xama':
      return <Sparkles size={size} />;
    case 'artifice':
      return <Wrench size={size} />;
    case 'cavaleiro':
      return <Shield size={size} />;
    case 'canhoneiro':
      return <Bomb size={size} />;
    case 'shinobi_ruptura':
    case 'omnimage':
      return <Sparkles size={size} />;
    default:
      return <Shield size={size} />;
  }
}

