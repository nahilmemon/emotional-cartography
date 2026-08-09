// ----------------------- Audio ---------------------------- //
// Sample audio files
const rainAudioSample = new Audio("rain.mp3");
const fireplaceAudioSample = new Audio("fireplace.mp3");
// Store all audio files in an array
const audioSamplesArray = [rainAudioSample, fireplaceAudioSample];

// ------------------------ Map ----------------------------- //
let leafletMap;
// Marker to represent the user
let userMarker;
// Sample map markers
let campusMarker;
let homeMarker;
// Store all map markers in an array
let markersArray = [];

// Keep track of the lat long coordinates of where the user currently is located
let currentLocationOfUser = null;

// How close you need to be to a marker to trigger an audio recording (in meters)
let maxDistanceToMarker = 100;

// To keep track of whether the user is manually moving the map interface or
// if the user is walking around and wants the map's center/boundaries to follow them
let shouldMapAutoCenterOntoUserBeOn = true;

// Button to follow the user's location nd recenter the map accordingly
let mapRecenterButton = document.getElementById("mapRecenterButton");


// Marker appearances
// Default marker appearance for when the user is not close to the marker
const defaultIcon = new L.Icon.Default(); // standard blue leaflet marker
// Marker appearance for when the user is close to the marker
const nearIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-green.png', // green marker
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

// Set the icon picture for the user marker
let userMarkerIcon = L.icon({
  iconUrl: "map person icon.svg",
  iconSize: [50, 50],
  iconAnchor: [25, 33]
});

// ------------------- Splash Screen Modal ------------------------ //
// To create the associated modal object for the splash screen modal in the html
let splashScreenModal;
// More info button to trigger re-opening the splash screen modal
let splashScreenButton;
// The div containing the modal
let splashScreenModalDiv;

// ---------------------------------------------------------- //
function setup() {
  // Create map
  createMap();

  // Note to self: might not end up needing to use this
  // createCanvas(windowWidth, windowHeight);
  noCanvas();

  
  // Add some initial map markers
  setInitialMarkers();

  // Start live tracking of the user
  startUserLiveTracking();

  // ------------------- Splash Screen Modal ------------------------ //
  // More info button to trigger re-opening the splash screen modal
  splashScreenButton = document.getElementById('splashScreenButton');

  // Create the associated modal object for the splash screen modal in the html
  splashScreenModal = new bootstrap.Modal(document.getElementById('splashScreenModal'));

  // Get the div containing the splash screen modal
  splashScreenModalDiv = document.getElementById('splashScreenModal');

  // Show the splash screen modal
  splashScreenModal.show();

  // Hide the more info button when the splash screen opens
  splashScreenModalDiv.addEventListener('show.bs.modal', event => {
    splashScreenButton.classList.add('hide');
  });

  // Show the more info button when the splash screen closes
  splashScreenModalDiv.addEventListener('hide.bs.modal', event => {
    splashScreenButton.classList.remove('hide');
  });

  // ----------------- Map Event Listeners ---------------------- //
  // Attaching click event listeners
  // For handling map click event
  leafletMap.on("click", onMapClick);

  // Recalculate if the user is near the visible map markers if the user pans or zooms in/out of the map
  leafletMap.on("moveend", function() {
    // console.log("Map moved! Recalculating visible marker distances...");
    calcDistanceBetweenUserAndVisibleMarkers();
  });

  // Turn off auto-recentering of map if the user drags the map on the screen
  leafletMap.on("dragstart", function(event) {
    handleUserInteractionWithMap();
    console.log("The map has been dragged");
  });

  // Turn off auto-recentering of map if the user zooms the map in or out
  leafletMap.on("zoomstart", function(event) {
    handleUserInteractionWithMap();
    console.log("The map has been zoomed in/out");
  });

  // If the user clicks on the map recenter button, then hide it and recenter the map to follow the user's location
  mapRecenterButton.addEventListener("click", function(event) {
    console.log("Map recenter button clicked");
    if (currentLocationOfUser) {
      shouldMapAutoCenterOntoUserBeOn = true;
      leafletMap.setView(currentLocationOfUser);
      mapRecenterButton.classList.add("hide");
      console.log("Hiding map recenter button, following user position and recentering map accordingly");
    }
  });
}

function draw() {
  // background(100);
}

// ----------------------- Audio ---------------------------- //
// Stop an audio file. Note: there is no native stop method, so you have to pause and reset the timestamp 
// to the beginning of the audio file
function stopAudioFile(audioFile) {
  // Pause audio file
  audioFile.pause();
  // Reset the time of the audio sample to the beginning
  audioFile.currentTime = 0;
}

// Play an audio file
function playAudioFile(audioFile) {
  // If this specific audio file is already playing, don't restart it
  if (!audioFile.paused) {
    return;
  } else{
    // Otherwise, stop all other audio files first
    audioSamplesArray.forEach(function(currentAudioSample) {
      stopAudioFile(currentAudioSample);
    });
    // Play desired audio file
    audioFile.play();
  }
}

// ------------------------ Map ----------------------------- //
// For handling map click events
function onMapClick(event) {
  // This logs the coordinates of where you clicked on the map
  console.log(event.latlng);
}

// Create and setup the initial map
function createMap() {
  // Create a map object using the leaflet library, centered at the Paladium dorms with a zoom level of 13
  leafletMap = L.map('leafletMap').setView([40.73248, -73.99688], 13);

  // Use OpenStreetMap for the map tiles
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="http://www.openstreetmap.org/copyright">OpenStreetMap</a>'
  }).addTo(leafletMap);
}

// Create and add a map marker to show where the user is currently located
function setUserMarker(startingLocation) {
  // Create the user map marker at their current location
  userMarker = L.marker(
    startingLocation, 
    {icon: userMarkerIcon}
  ).addTo(leafletMap);
  // Is this necessary/useful/problematic to show?
  // Attach popup text to this marker
  userMarker.bindPopup("This is where you are right now");
}

// Update the location of the user marker
function updateUserMarker(newLocation) {
  userMarker.setLatLng(newLocation);
}

// Temp function to add some hard coded map markers
// Note to self: 
function setInitialMarkers() {
  // Create a map marker at the campus
  campusMarker = L.marker([40.692804, -73.987731]).addTo(leafletMap);
  // Attach popup text to this marker
  campusMarker.bindPopup("<b>Makerspace Wonderland</b><br>full of joy and curiosity");
  // Attach an audio file to this marker (note: associatedAudio is a custom data property I added)
  campusMarker.associatedAudio = rainAudioSample;
  // Attach a state boolean for whether this marker is near the user (note: isNearUser is a custom data 
  // property I added)
  campusMarker.isNearUser = false;

  // Create a map marker at Water's Soul (statue near home)
  homeMarker = L.marker([40.730873, -74.028320]).addTo(leafletMap);
  // Attach popup text to this marker
  homeMarker.bindPopup("<b>Water's Soul</b><br>shh...");
  // Attach an audio file to this marker
  homeMarker.associatedAudio = fireplaceAudioSample;
  // Attach a state boolean for whether this marker is near the user
  homeMarker.isNearUser = false;


  // Add these markers to markersArray
  markersArray.push(campusMarker);
  markersArray.push(homeMarker);
}

// This function starts tracking the location of the user whenever their device detects a change 
// in the user's current position
function startUserLiveTracking() {
  if (navigator.geolocation) {
    navigator.geolocation.watchPosition(
      function (position) {
        // Get the raw device coordinates and convert this into a leaflet LatLng object
        currentLocationOfUser = L.latLng(position.coords.latitude, position.coords.longitude);
        console.log(currentLocationOfUser);

        // If the userMarker has not yet been set, then create one
        if (!userMarker) {
          console.log("start");
          // Create the user marker
          setUserMarker(currentLocationOfUser);
          console.log("end");
          
          // Update the center of the map the first time the map has loaded
          leafletMap.setView(currentLocationOfUser);
        } 
        // Otherwise, update its location
        else {
          // Update location of user marker
          updateUserMarker(currentLocationOfUser);

          // Recenter the map, but only if the user is in walking mode (i.e. didn't drag or zoom the map)
          if (shouldMapAutoCenterOntoUserBeOn) {
            leafletMap.setView(currentLocationOfUser);
          }
        }
        
        // Recalculate how close the user is to each visible marker based on their new current position
        calcDistanceBetweenUserAndVisibleMarkers();
      },
      function (error) {
        console.error("Error retrieving geolocation data: ", error.message);
      },
      {
        // Forces the user's device to use the built-in GPS instead of nearby cellular tower 
        // approximations to get a higher location accuracy
        enableHighAccuracy: true,
        // Wait up to 10 seconds for a response
        timeout: 10000,
        // Forces fresh location data to be used instead of cached data
        maximumAge: 0
      }
    );
  } else {
    console.error("Geolocation is not supported by this browser...");
  }
}

// Calculate distance between the user and surrounding visible map markers
function calcDistanceBetweenUserAndVisibleMarkers() {

  // In case the sketch/GPS hasn't figured out the user's location yet, abort mission
  if (currentLocationOfUser == null) {
    return;
  } else {
    // Get the boundary for what portion of the map is currently visible on the screen 
    let visibleMapBoundary = leafletMap.getBounds();

    // Figure out which markers are actually visible by iterating over all the markers available
    // Note to later self: figure out more efficient way to narrow down the markers to focus on
    markersArray.forEach(function(marker) {
      // Figure out which markers are within the visible portion of the map
      if (visibleMapBoundary.contains(marker.getLatLng())) {
        let distance = currentLocationOfUser.distanceTo(marker.getLatLng());
        // console.log("Distance to marker: " + distance.toFixed(1) + "m.");

        // If the distance is within the desired max distance to the marker, then change the marker's
        // appearance and play the associated marker's audio file
        if (distance <= maxDistanceToMarker) {
          // Only change the state of the marker if it previously wasn't considered nearby
          if (!marker.isNearUser) {
            // Change the marker's appearance to green
            marker.setIcon(nearIcon);
            // Change the state of the marker
            marker.isNearUser = true;
            // Start playing the audio file associated with this marker for the first time
            playAudioFile(marker.associatedAudio);
          }
        } 
        // Otherwise, if the user is too far away from the marker, turn off the audio file
        else {
          // Only change the state of the marker if it was previously considered nearby
          if (marker.isNearUser) {
            // Change the marker's appearance back to blue
            marker.setIcon(defaultIcon);
            // Change the state of the marker
            marker.isNearUser = false;
            // Stop playing the audio file if the user walked away from it
            if (!marker.associatedAudio.paused) {
              stopAudioFile(marker.associatedAudio);
            }
          }
        }
      }
    });
  }
}

// If the user moves the map manually on the screen (by dragging or zooming), 
// then turn off the auto-recentering of the map based on the user's location
function handleUserInteractionWithMap() {
  console.log("The user is moving the map manually.");
  shouldMapAutoCenterOntoUserBeOn = false;
  console.log("The user has dragged/zoomed the map --> turning off the map's auto centering feature to no longer follow the user.");
  
  // Show the map recenter button now that it's not automatically recentering
  // in case they want to turn that feature back on later
  mapRecenterButton.classList.remove("hide");
}