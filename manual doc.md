curl



Digit 1 pressed: (id 10)

    call arrives
curl -X POST http://localhost:3000/api/ivr/welcome -d "CallSid=CA_DEMO_010&From=%2B12025550143&To=%2B18885550199"

    caller presses 1
curl -X POST http://localhost:3000/api/ivr/menu -d "CallSid=CA_DEMO_010&Digits=1"

    call ends
curl -X POST http://localhost:3000/api/ivr/status-callback -d "CallSid=CA_DEMO_010&CallStatus=completed&CallDuration=47"



Digit 2 pressed: (id 11)

    call arrives
curl -X POST http://localhost:3000/api/ivr/welcome -d "CallSid=CA_DEMO_011&From=%2B12025550199&To=%2B18885550199"

    caller presses 2
curl -X POST http://localhost:3000/api/ivr/menu -d "CallSid=CA_DEMO_011&Digits=2"    

    caller says something
curl -X POST http://localhost:3000/api/ivr/recording-complete -d "CallSid=CA_DEMO_011&RecordingUrl=https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3&RecordingDuration=18"


    call ends
curl -X POST http://localhost:3000/api/ivr/status-callback -d "CallSid=CA_DEMO_011&CallStatus=completed&CallDuration=25"



No answer: (id 12)

    call arrives
curl -X POST http://localhost:3000/api/ivr/welcome -d "CallSid=CA_DEMO_012&From=%2B14155550100&To=%2B18885550199"

    call ends 
curl -X POST http://localhost:3000/api/ivr/status-callback -d "CallSid=CA_DEMO_012&CallStatus=no-answer&CallDuration=0"
