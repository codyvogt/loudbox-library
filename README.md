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

## New music, added by itself

Once a day GitHub checks the artists' own YouTube channels in [channels.csv](channels.csv) for new official videos with at least 300,000 views. It adds them to [new-videos.csv](new-videos.csv), and they go into New Music for 120 days. They stay in Everything, their decade and the artist's stations for good.

- New videos also go into the artist's genre stations (Metal, Punk & Pop-Punk, Country and so on), and into your own stations if they already hold that artist. They sit at the front of those lists for 120 days, so they come up more often. Smaller scenes only need 50,000 views.
- Record labels are followed too (`new music` = `label`, 20,000 views). The band is read from the video's title, and the station is the one in the `stations` column.
- Follow another artist: add a line to channels.csv, `channel,artist,active since,new music,stations,mine`. The channel is the ID that starts with `UC` (on YouTube: the channel's About > Share > Copy channel ID).
- `new music`: `yes`, or `hits` to only put their videos in New Music from 10 million views.
- Take one out: put its link in [remove.txt](remove.txt).
- Look right now: **Actions** > Rebuild library > Run workflow.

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

## Write bumpers and joke ads

Edit [bumpers.csv](bumpers.csv): `type,art,headline,lines,price,fine print`

- `type`: `promo` (plays between videos) or `ad` (plays in commercial breaks, when a viewer has them on).
- `art`: `boombox`, `phone`, `spray`, `tape`, `cereal`, `pencil`, `tv`, `sneaker` or `guitar`.
- `lines`: up to 3 for a promo. For an ad, the opening question and then up to 3 selling points. Separate with `;`.
- `price` and `fine print` are for ads only.

Needs Loudbox 1.3.0 or newer.

## Add real commercials

Edit [commercials.csv](commercials.csv): `link,title,year`

- Use YouTube links to single commercials. Loudbox skips anything longer than about two minutes.
- The year must be 1980 to 1999. Put `1980s` or `1990s` if you don't know it exactly. Other years are left out.
- They play only when a viewer turns Commercials on.

Needs Loudbox 1.3.0 or newer.

## Remove videos

Put the YouTube link on its own line in [remove.txt](remove.txt).

Song data: [Wikidata](https://www.wikidata.org) (CC0). 
