function getNormalizedTimeOfDay(){
    //i ended up writing all these in vscode
    //could have used webstorm but i don't have it installed here
    // and i think webstorm is charged too?
    
    //oh nvm, its possible to use it non-commercially for free now

    //do your math compiler!
    let secondsPerDay = 24 * 60 * 60;

    let currentTime = hour() * 3600 + minute() * 60 + second()


    return currentTime / secondsPerDay;
}

function getNormalizedColor(col){
    return [
        red(col) / 255,
        green(col) / 255,
        blue(col) / 255
    ];
}