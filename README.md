# Loudbox library

The video list the Loudbox TV app downloads. It holds YouTube links and song details only, no video files.

## Add videos

1. Open [my-videos.csv](my-videos.csv) and click the pencil.
2. Add one line per video: `link,title,artist,year,stations`
3. Click **Commit changes**.

```
https://youtu.be/dQw4w9WgXcQ,Never Gonna Give You Up,Rick Astley,1987,The Big Ones
https://youtu.be/VIDEO_ID,"Title, with a comma",Artist Name,2024,Party Night;Pop
```

- Year and stations are optional. Separate several stations with `;`.
- A station name that doesn't exist yet becomes a new station.
- Every video also goes into Everything and its decade.

The list rebuilds in under a minute and is live a few minutes later. Each TV checks every 6 hours and shows the new videos the next time Loudbox is opened. The **Actions** tab lists any line that was skipped and why.

## Add stations and categories

Edit [stations.csv](stations.csv): `station,category,description,from,artists,years`

```
90s Hip-Hop,Throwbacks,Boom bap and G-funk,Old School Hip-Hop,,1990-1999
Women of Rock,Throwbacks,Turn it up,,Joan Jett;Heart;Pat Benatar;Garbage;Hole,
Road Trip,My Picks,Windows down,Classic Rock;Country,,
Cookout,My Picks,Songs I chose,,,
```

- A category that doesn't exist yet is created, above Artists.
- `from`, `artists` and `years` fill the station from the library. A video must match every one you fill in. Separate several with `;`.
- Leave all three empty to choose the videos yourself: put the station's name in my-videos.csv.
- Use an existing station's name to move it to another category or change its description.
- Put `hide` as the category to take a station off every TV.
- Use quotes around anything that contains a comma.

## Remove videos

Put the YouTube link on its own line in [remove.txt](remove.txt).

Song data: [Wikidata](https://www.wikidata.org) (CC0). Commercials: [Internet Archive](https://archive.org).
