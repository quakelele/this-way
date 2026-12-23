import type { TodayPrayerTime } from 'entities/PrayerTimes/model/types';
import styles from '../PrayerTimes/PrayerTimes.module.scss';
import { useTranslation } from 'shared/hooks/useTranslation';
import { getPrayerIcons } from 'entities/PrayerTimes/utils/prayerIcons';

interface PrayerItemProps {
  prayer: TodayPrayerTime;
  isActive: boolean;
  /** The prayer to come. */
  isNext: boolean;
}

export const PrayerItem: React.FC<PrayerItemProps> = ({ prayer, isActive, isNext }) => {
  const { t } = useTranslation();
  const prayerIcons = getPrayerIcons(t); // 👈 вызов функции с t

  const Icon = prayerIcons[prayer.prayer]?.icon;

  return (
    <div className={`${styles.prayerItem} ${isActive ? styles.active : isNext ? styles.next : ''}`} aria-current={isActive ? 'time' : undefined}>
      <div className={styles.prayerInfo}>
        {Icon && (
          <Icon
            size={23}
            strokeWidth={1.65}
            className={styles.icon}
            aria-hidden="true"
          />
        )}
        <span className={styles.prayerName}>{t(prayer.prayer)}</span> {/* 👈 переведённое имя */}
      </div>
      <span className={styles.prayerTime}>{prayer.time}</span>
    </div>
  );
};
