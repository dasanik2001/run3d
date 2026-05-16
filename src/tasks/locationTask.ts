import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { LOCATION_TASK_NAME } from '../constants';
import { processBackgroundLocations } from '../services/recordingSession';

TaskManager.defineTask(LOCATION_TASK_NAME, ({ data, error }) => {
  if (error) {
    console.warn('[Run3D] background location error', error.message);
    return;
  }
  const locations = (data as { locations?: Location.LocationObject[] })
    ?.locations;
  if (locations?.length) {
    processBackgroundLocations(locations);
  }
});
