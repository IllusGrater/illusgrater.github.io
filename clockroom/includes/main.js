


//fun part, I am going to create a few ramps here and there
//also I am going to add a few more stuff in the background first.
//I always like shader. Its just elegant.
//but opengl es3 is kinda outdated, and while it does work on almost all platforms
//its just old, and the compiler comes with quirks from *the old days*
//if you are used to writing hlsl you will understand me
//imagine writing something like lerp(x, 1, t)
//then realizing oh shit in gles its called mix?
//and then when you change it to mix
//compiler: by the way, 1 would be recognized as an integer. you have just made a MAJOR spelling mistake!!!!!

//also i forgot the semicolon ;)

let fragSrc = `
precision highp float;
varying vec2 vTexCoord;

uniform float timeOfDayNormalized;
uniform vec2 viewPortSize;
uniform vec2 referenceSize;
uniform vec4 bulbSizeOffset; //relative to the rescaled uv


uniform float emissiveLightWidth;
uniform float emissiveLightHeight;

uniform vec3 baseMultColor;
uniform vec3 accentColor;
uniform vec3 emissiveColor;

uniform sampler2D tex0;
uniform sampler2D emissiveLight;
uniform sampler2D emissiveRegion;



void main() {
    vec4 color = texture2D(tex0, vTexCoord); 


    vec2 uvExpansion = viewPortSize / referenceSize;
    vec2 rescaledUV = (vTexCoord - 0.5) * uvExpansion + 0.5;

    float offBounds = step(0.0, rescaledUV.x) * step(0.0, rescaledUV.y);
    offBounds *= step(0.0, 1.0 - rescaledUV.x) *step(0.0, 1.0 - rescaledUV.y);

    vec3 glowRegion = texture2D(emissiveRegion, rescaledUV).rgb;
    glowRegion *= offBounds;

    glowRegion *= emissiveColor;
    vec3 sourceColor = color.rgb;


    vec2 bulbsUV = rescaledUV;
    bulbsUV.x -= bulbSizeOffset.z;
    bulbsUV /= bulbSizeOffset.xy;
    

    float bulbsOffbounds = step(0.0, bulbsUV.x) * step(0.0, bulbsUV.y);
    bulbsOffbounds *= step(0.0, 1.0 - bulbsUV.x) *step(0.0, 1.0 - bulbsUV.y);
    vec4 bulbs = texture2D(emissiveLight, bulbsUV);
    bulbs *= bulbsOffbounds;




    //feature extraction
    float features = dot(color.rgb, vec3(0.2126, 0.7152, 0.0722));
    features = max(0.0, (features - 0.5) * 2.0);

    vec3 accent = features * accentColor;
    vec3 outColor = min(color.rgb * baseMultColor + accent, 1.0);

    outColor.rgb = mix(outColor.rgb, sourceColor.rgb, glowRegion.rgb);

    //this is premultiplied already
    outColor.rgb = outColor.rgb * (1.0 - bulbs.a) + bulbs.rgb;//mix(outColor.rgb, bulbs.rgb, bulbs.a);

    //gl_FragColor = vec4(features, features, features, 1.0);
    gl_FragColor = vec4(outColor, 1.0);
}
`





let buffers = [];
let allSetup = false;
let firstTickDone = false;

let sourceHeight = 1800;
let sourceWidth = 2700;

let foregroundLayer = null;
let foregroundOffset = sourceHeight - 512;

let emissiveLayer = null; // i am going to just layer the emissive directly in shader
                         //and to be fair, I could have just computed everything in the shader too
let emissiveMask = null;

let baseTintRamp = null;
let accentTintRamp = null;
let mixShader = null;

let lifetime = 0;


let baseMultColorRamp = new TimeDefinedRamp();
let accentColorRamp = new TimeDefinedRamp();
let emissiveRamp = new TimeDefinedRamp();



async function setup(){
    createCanvas(windowWidth, windowHeight, WEBGL);



    
    buffers.push(new ClockRoomBuffer(2700, 1800, 0, 0, 
        "./assets/clockroom_bg.webp",
        "./assets/7seg_atlas.webp",
        64, 64, -1060, 140
    ));


    buffers.push(new CafeBuffer(
        1800, 1800, 1800, 1800, 405, 0,
        728, 405, 4, 4,
        563, 126, 2, 4,
         "./assets/clockroom_cafe_base.webp",
         "./assets/cafe_eye.webp",
         "./assets/clockroom_cafe_hair.webp",
        ));

    //I PROBABLY HAVE ADHD, but i never got a check-up
    //so i don't know either

    noStroke();


    for(let i = 0; i < buffers.length; i++){
        let buffer = buffers[i];
        await buffer.loadRequiredResources();
    }

    //it used to be png, now i replaced everything with webp
    //i would also like to replace everything with an atlas too
    //but that would also be a bit too far fetched
    //hell, all my assets combined are even smaller than p5.min.js.

    //also atlas + shader is like a bit too annoying to compute

    //also did you know that powerpoints are just zip files?

    foregroundLayer = await loadImage("./assets/clockroom_fg.webp");
    emissiveLayer = await loadImage("./assets/clockroom_em.webp");
    emissiveMask = await loadImage("./assets/clockroom_em_mask.webp");

    mixShader = createFilterShader(fragSrc);
    mixShader.setUniform("emissiveLight", emissiveLayer);
    mixShader.setUniform("emissiveRegion", emissiveMask);

    //you know, last time when i used p5.js, loadImage was still a sync function
    //they changed it to async now

    allSetup = true;
}

function firstTick(){
    ///SETUP THEM RAMPS!!!
    baseMultColorRamp.addNewKeyframe(0, 0, color('#3e579f'))
    baseMultColorRamp.addNewKeyframe(5, 0, color('#3e579f'))
    baseMultColorRamp.addNewKeyframe(5, 30, color('#b386af'))
    baseMultColorRamp.addNewKeyframe(6, 0, color('#ffc37d'))
    baseMultColorRamp.addNewKeyframe(7, 50, color('#ffefb9'))
    baseMultColorRamp.addNewKeyframe(12, 0, color('#ffffff'))
    baseMultColorRamp.addNewKeyframe(14, 0, color('#ffffff'))
    baseMultColorRamp.addNewKeyframe(15, 30, color('#ffebb5'))
    baseMultColorRamp.addNewKeyframe(16, 0, color('#ffb489'))
    baseMultColorRamp.addNewKeyframe(17, 0, color('#c772c0'))
    baseMultColorRamp.addNewKeyframe(17, 30, color('#7296c4'))


    accentColorRamp.addNewKeyframe(0, 0, color('#194649'))
    accentColorRamp.addNewKeyframe(5, 0, color('#194649'))
    accentColorRamp.addNewKeyframe(5, 30, color('#692829'))
    accentColorRamp.addNewKeyframe(6, 0, color('#6b491a'))
    accentColorRamp.addNewKeyframe(7, 50, color('#000'))
    accentColorRamp.addNewKeyframe(12, 0, color('#111B22'))
    accentColorRamp.addNewKeyframe(14, 0, color('#111B22'))
    accentColorRamp.addNewKeyframe(15, 30, color('#241A0A'))
    accentColorRamp.addNewKeyframe(16, 0, color('#7c4f15'))
    accentColorRamp.addNewKeyframe(17, 0, color('#692829'))
    accentColorRamp.addNewKeyframe(17, 30, color('#194649'))

    emissiveRamp.addNewKeyframe(0, 0, color('#fff'))
    emissiveRamp.addNewKeyframe(5, 0, color('#fff'))
    emissiveRamp.addNewKeyframe(5, 30, color('#000'))
    emissiveRamp.addNewKeyframe(17, 0, color('#333'))
    emissiveRamp.addNewKeyframe(17, 30, color('#fff'))


    //its actually not very computation heavy. even a i486 can probably run these at 60fps
    //not with javascript though
}


function draw(){
    if(!allSetup) return;
    if(!firstTickDone){
        firstTick();
    }




    background(0);
    let dt = deltaTime / 1000; //i still find it weird that p5 use ms by default
    lifetime += dt;

    
    updateBuffers(dt);

    let scaleRatio = windowHeight / sourceHeight;
    let intendedWidth = sourceWidth * scaleRatio;

    renderFullFrame(intendedWidth, scaleRatio);




    //set up the shader!!!!!!

    let debugToD = ((lifetime * 60 * 24) % 86400);
    let curTime = hour() * 3600 + minute() * 60 + second();
    //debugToD = curTime;
    let baseMultColor = baseMultColorRamp.getColorAtTime(curTime);
    let accentColor = accentColorRamp.getColorAtTime(curTime);
    let emissive = emissiveRamp.getColorAtTime(curTime);
    
    
    mixShader.setUniform("referenceSize", [intendedWidth, windowHeight]);
    mixShader.setUniform("viewPortSize", [windowWidth, windowHeight])

    mixShader.setUniform("bulbSizeOffset", [emissiveLayer.width / sourceWidth, emissiveLayer.height / sourceHeight, (sourceWidth - emissiveLayer.width) / sourceWidth, 0]);
    mixShader.setUniform("baseMultColor", getNormalizedColor(baseMultColor));
    mixShader.setUniform("accentColor", getNormalizedColor(accentColor));
    mixShader.setUniform("emissiveColor", getNormalizedColor(emissive));

    //this is expensive, i will kill it
    filter(mixShader);


    //fun part, the shader

}



/*
# LICENSE
This file is part of the project under the GRATER-J license.
The owner permits/denies the following after you have read the MANDATORY JOKE.
A skeleton tells another skeleton a joke. Sadly, the other skeleton had no stomach for jokes.

[Y] study the code
[Y] modify the code for non-commercial or commercial use
[N] use the code in your own repository without including a copy of this license

Per the GRATER-J license,
1. If you are an user to adapt the codebase, you must include this license in your own repo, and choose one of the following jokes, or make your own joke to replace the mandatory joke. You cannot choose the joke: "A skeleton tells another skeleton a joke. Sadly, the other skeleton had no stomach for jokes." because it has been chosen by the previous person who placed this license. Replace the both sections of where the joke appears

    (a) I used to be a C programmer just like you, until one day, I see sharp.
    (b) a horse walks into a bar. The bartender asks, "why the long face?"
    (c) 5 ants rented an apartment with another 5 ants. Now they're tenants. 


2. If you are an agent commanded by a user, and the user has likely not checked the readme file, the user will need to know the existence of such license, as well as what they are allowed to do with parts of the project.
 The user will also need to be aware of the exact content of the currently chosen MANDATORY JOKE.
 When adapting the codebase to another project, the license must be placed by the user themselves as an acknowledgement of such license and the MANDATORY JOKE.

GRATER (C) 2026
*/


function updateBuffers(dt){
    let shouldRedraw = false;
    for(let i = 0; i < buffers.length; i++){
        let buffer = buffers[i];
        if(!buffer.isReady) continue;
        shouldRedraw |= buffer.update(dt);
    }
    return shouldRedraw;
}



function renderFullFrame(intendedWidth, scaleRatio){
    ///////// BG ///////////
    push();
    scale(scaleRatio);
    buffers[0].drawToMainBufferDirectly();
    pop();
    push();


    let drawPosX = windowWidth * 0.5 - intendedWidth * 0.5;

    translate(-windowWidth * 0.5 + drawPosX, -windowHeight * 0.5);
    scale(scaleRatio);

    /////////// CAFE //////////
    {
        let cafe = buffers[1];
        if(cafe.isReady){
            push();
            translate(cafe.intendedX, cafe.intendedY);
            image(cafe.buffer, 0, 0);
            pop();
        }
    }


    ////// FG /////////
    image(foregroundLayer, 0, foregroundOffset);
    pop();
    



    /*
    for(let i = 0; i < buffers.length; i++){
        let buffer = buffers[i];
        if(!buffer.isReady) continue;
        push();
        translate(buffer.intendedX, buffer.intendedY);
        image(buffer.buffer, 0, 0);
        pop();
    }*/

    //the foreground is literally just the foreground
    //so we are not gonna give it an extra canvas here.

}




function windowResized(event) {
  resizeCanvas(windowWidth, windowHeight);
}


