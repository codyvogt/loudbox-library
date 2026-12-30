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

The list rebuilds in about a minute. Each TV checks every 6 hours and shows the new videos the next time Loudbox is opened. The **Actions** tab lists any line that was skipped and why.

## Remove videos

Put the YouTube link on its own line in [remove.txt](remove.txt).

Song data: [Wikidata](https://www.wikidata.org) (CC0). Commercials: [Internet Archive](https://archive.org).
