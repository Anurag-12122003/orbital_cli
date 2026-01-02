### chapter 1 -> Installation & setup
1- create a client folder and install nextJs & shadcnUi
2- create server folder and init with express

### chapter 2 -> Database ->server
# 1- install prisma into server and prisma client into client
    npm i prisma @prisma/client
    npx prisma init
    update the schema.prisma file 
    
# 2- Get DB url from neon database
    we use neon a postgress database so we get url from neon db
# 3- make a test migration(optional)
    use this command after add test model to sysc into database -> npx prisma migrate dev
    initialize prismaclient in file name db.js

### chapter 3 -> Auth using better-auth ->server
1- install better-auth -> npm i better-auth

2- setup better-auth into express
    you should go to its docs its easy to implement
    better auth add some model in schema.prisma file
    
3- create login & homepage ui ->client part
    login -> we create a route [sign-in] this contain LoginForm component

4- implement authentication in nextjs ->client 
    install better-auth in client make a auth-client.ts file for authentication logic is write here

### chapter 4 -> Implement Device flow
1- What is device flow and how it works
    Device Flow allows a user to log in on another device (like a phone or laptop) to authorize a limited-input device (like a smart TV, IoT device, or CLI tool).

    1. The device requests authorization from the server.
    2. The server returns a device code and user instructions.
    3. The device shows the user a verification URL and code.
    4. The user opens the URL on another device and logs in.
    5. The device keeps checking (polling) for user approval.
    6. After approval, the server issues an access token.
    7. The device uses the token to access protected resources.


    Device  ──> Auth Server (device_code)
    Device <──  user_code + URL

    User ──> Browser ──> Auth Server (login + approve)

    Device ──> Auth Server (poll)
    Device <──  Access Token

    
2- implement device flow plugin using better-auth
    add plugin deviceAuthorization in auth.js file,
    npm i commander chalk boxen yocto-spinner @clack/prompts figlet
    these are help me make aur cli is beautiful
    step 1- create a folder server/cli/main.js make this alway executable using git bash terminal in this add this command "chmod +x cli/main.js";
    step 2- add this on pakage.json file 
        "bin":{
            "orbital":"./cli/main.js"
        },
    step 3- go to git bash terminal run command "npm link"

3- create device and approve page in client
    we have many function which are available on better-auth docs , device authorization 

4- write logic to save access token
    we make a token.js file it have function to store remove or other method related to token.

### chapter 5 -> Google AI service integration
1- install ai-sdk in backend
    go and visit ai-sdk.dev "npm i ai" and install dependencies of google ai provider "npm install @ai-sdk/google", get API_KEY from google-ai-console

2- config google ai

3- init AI-service
    
### chapter 6 -> Add chatting features
1- Add conversation model to store our conversation
    create a conversation moder under schema.prisma

2- implement wakeup command to start our orbital cli
    add a new file commands/ai/wakeup.js here we implement wakeup command

3- implement chat feature with ai
    make chat.service.js where bunch of method and chatwithAi.js where we implement the logic of chatting so we installed " npm i marked marked-terminal " it is used in marked-down formated 

### chapter 7 -> AI agent tools in implementation
1- what is ai agents and tools
   "ai model alone is its like a brain with no hands", this hands is known as tools 'web-search, urlcontext, get_weather'
2- Add tool config in tool.config.js
3- implement chat with ai tool in chat-with-ai-tool.js file

### chapter 8 -> 