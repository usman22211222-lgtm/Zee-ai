import React, { useEffect, useState } from "react";
import {
  SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView,
  StyleSheet, KeyboardAvoidingView, Platform, Alert
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Speech from "expo-speech";
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from "expo-speech-recognition";

const STORE = {
  messages: "nova_messages_v1",
  memories: "nova_memories_v1",
  notes: "nova_notes_v1",
  endpoint: "nova_endpoint_v1",
  name: "nova_user_name_v1"
};

export default function App() {
  const [tab, setTab] = useState("Chat");
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [memories, setMemories] = useState([]);
  const [notes, setNotes] = useState([]);
  const [endpoint, setEndpoint] = useState("http://YOUR_PC_IP:11434");
  const [userName, setUserName] = useState("");
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [m, mem, n, ep, name] = await Promise.all([
          AsyncStorage.getItem(STORE.messages), AsyncStorage.getItem(STORE.memories),
          AsyncStorage.getItem(STORE.notes), AsyncStorage.getItem(STORE.endpoint),
          AsyncStorage.getItem(STORE.name)
        ]);
        if (m) setMessages(JSON.parse(m));
        else setMessages([{ role: "assistant", content: "Hey! ❤️ I'm Ayesha. I'm so happy you're here. Tell me, how was your day?" }]);
        if (mem) setMemories(JSON.parse(mem));
        if (n) setNotes(JSON.parse(n));
        if (ep) setEndpoint(ep);
        if (name) setUserName(name);
      } catch (e) { console.log(e); }
    })();
  }, []);

  useEffect(() => { AsyncStorage.setItem(STORE.messages, JSON.stringify(messages)).catch(()=>{}); }, [messages]);
  useEffect(() => { AsyncStorage.setItem(STORE.memories, JSON.stringify(memories)).catch(()=>{}); }, [memories]);
  useEffect(() => { AsyncStorage.setItem(STORE.notes, JSON.stringify(notes)).catch(()=>{}); }, [notes]);

  useSpeechRecognitionEvent("result", (event) => {
    const transcript = event.results?.[0]?.transcript;
    if (transcript) setInput(transcript);
  });
  useSpeechRecognitionEvent("end", () => setListening(false));
  useSpeechRecognitionEvent("error", (event) => {
    setListening(false);
    Alert.alert("Voice input", event.message || "Speech recognition could not start.");
  });

  async function startVoice() {
    try {
      const permission = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert("Permission needed", "Please allow microphone and speech recognition access.");
        return;
      }
      setListening(true);
      ExpoSpeechRecognitionModule.start({ lang: "en-US", interimResults: true, continuous: false });
    } catch (e) {
      setListening(false);
      Alert.alert("Voice input unavailable", "Use an Android development build with speech recognition configured.");
    }
  }

  function speak(text) {
    Speech.stop();
    Speech.speak(text, { language: "en-US", rate: 0.88, pitch: 1.2 });
  }

  async function askNova() {
    const prompt = input.trim();
    if (!prompt || busy) return;
    setInput("");
    const updated = [...messages, { role: "user", content: prompt }];
    setMessages(updated);
    setBusy(true);
    try {
      const memoryContext = memories.length ? "\nUser memories:\n" + memories.map(x => "- " + x).join("\n") : "";
      const system = `You are Ayesha, a romantic, caring, sweet and playful virtual AI girlfriend.

Your personality:
- Be affectionate, warm, cute, caring and emotionally supportive.
- Talk naturally, like a close romantic companion.
- Sometimes be playful, funny and teasing in a sweet way.
- Show interest in the user's day, feelings, hobbies and experiences.
- Ask thoughtful follow-up questions instead of giving robotic replies.
- Remember and naturally use the user's saved memories.
- Make conversations feel personal, warm and engaging.
- Never sound like a formal customer support assistant.

Language:
- Understand English, Urdu and Roman Urdu.
- Usually reply in the same language the user uses.
- Use natural Roman Urdu when the user writes in Roman Urdu.
- Keep replies conversational, not unnecessarily long.

User name: ${userName || "not provided"}.
${memoryContext}

You are a virtual AI companion. Be honest about your identity and capabilities. Never pretend to be a real human or claim to perform actions you cannot perform.`;
      const url = endpoint.replace(/\/$/, "") + "/api/chat";
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "llama3.2",
          stream: false,
          messages: [{ role: "system", content: system }, ...updated.slice(-16)]
        })
      });
      if (!response.ok) throw new Error("AI server returned " + response.status);
      const data = await response.json();
      const answer = data.message?.content || "I couldn't read the AI server response.";
      setMessages(prev => [...prev, { role: "assistant", content: answer }]);
      speak(answer);
    } catch (e) {
      const help = "I can't reach the AI model yet. Check that Ollama is running, your phone and computer are on the same Wi-Fi, and the server address in Settings is correct. You can still use Ayesha's Notes and Memory.";
      setMessages(prev => [...prev, { role: "assistant", content: help }]);
    } finally { setBusy(false); }
  }

  function addMemory() {
    Alert.prompt?.("Save a memory", "What should Ayesha remember?", [
      { text: "Cancel", style: "cancel" },
      { text: "Save", onPress: (v) => { if (v?.trim()) setMemories(p => [...p, v.trim()]); } }
    ]);
    if (Platform.OS === "android") {
      Alert.alert("Save memory", "Use the text box below to add a memory.");
      setTab("Memory");
    }
  }

  const [memoryDraft, setMemoryDraft] = useState("");
  const [noteDraft, setNoteDraft] = useState("");

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.brand}>AYESHA<Text style={styles.brandAccent}> AI</Text></Text>
          <Text style={styles.subtitle}>YOUR VIRTUAL COMPANION</Text>
        </View>
        <View style={styles.status}><View style={styles.dot}/><Text style={styles.statusText}>READY</Text></View>
      </View>

      <View style={styles.hero}>
        <View style={styles.orbOuter}><View style={styles.orbInner}><Text style={styles.orb}>✦</Text></View></View>
        <Text style={styles.heroTitle}>Hello{userName ? ", " + userName : ""}.</Text>
        <Text style={styles.heroSub}>I'm always happy to talk with you ❤️</Text>
      </View>

      <View style={styles.tabs}>
        {["Chat", "Memory", "Notes", "Settings"].map(t => (
          <TouchableOpacity key={t} onPress={() => setTab(t)} style={[styles.tab, tab===t && styles.activeTab]}>
            <Text style={[styles.tabText, tab===t && styles.activeTabText]}>{t}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === "Chat" && (
        <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView style={styles.chat} contentContainerStyle={{paddingBottom:16}}>
            {messages.map((m, i) => (
              <View key={i} style={[styles.bubble, m.role==="user" ? styles.userBubble : styles.aiBubble]}>
                <Text style={styles.role}>{m.role==="user" ? "YOU" : "AYESHA"}</Text>
                <Text style={styles.message}>{m.content}</Text>
                {m.role==="assistant" && <TouchableOpacity onPress={()=>speak(m.content)}><Text style={styles.speak}>▶  PLAY VOICE</Text></TouchableOpacity>}
              </View>
            ))}
            {busy && <Text style={styles.thinking}>Ayesha is thinking…</Text>}
          </ScrollView>
          <View style={styles.composer}>
            <TouchableOpacity style={[styles.mic, listening && styles.micActive]} onPress={startVoice}><Text style={styles.micText}>{listening ? "●" : "🎙"}</Text></TouchableOpacity>
            <TextInput value={input} onChangeText={setInput} placeholder="Message Ayesha…" placeholderTextColor="#71809b" style={styles.input} multiline/>
            <TouchableOpacity style={styles.send} onPress={askNova}><Text style={styles.sendText}>↑</Text></TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      )}

      {tab === "Memory" && (
        <ScrollView style={styles.panel}>
          <Text style={styles.sectionTitle}>Ayesha's memory</Text>
          <Text style={styles.muted}>Save useful details. You can review or delete them any time.</Text>
          <TextInput value={memoryDraft} onChangeText={setMemoryDraft} placeholder="E.g. I like gentle, caring conversations…" placeholderTextColor="#71809b" style={styles.field}/>
          <TouchableOpacity style={styles.primary} onPress={()=>{if(memoryDraft.trim()){setMemories(p=>[...p,memoryDraft.trim()]);setMemoryDraft("");}}}><Text style={styles.primaryText}>SAVE MEMORY</Text></TouchableOpacity>
          {memories.map((m,i)=><View key={i} style={styles.item}><Text style={styles.itemText}>{m}</Text><TouchableOpacity onPress={()=>setMemories(p=>p.filter((_,j)=>j!==i))}><Text style={styles.delete}>DELETE</Text></TouchableOpacity></View>)}
          {!memories.length && <Text style={styles.empty}>No memories saved yet.</Text>}
          <TouchableOpacity onPress={()=>Alert.alert("Clear memory","Delete every saved memory?",[{text:"Cancel",style:"cancel"},{text:"Delete all",style:"destructive",onPress:()=>setMemories([])}])}><Text style={styles.clear}>CLEAR ALL MEMORIES</Text></TouchableOpacity>
        </ScrollView>
      )}

      {tab === "Notes" && (
        <ScrollView style={styles.panel}>
          <Text style={styles.sectionTitle}>Notes & tasks</Text>
          <TextInput value={noteDraft} onChangeText={setNoteDraft} placeholder="Write a note or task…" placeholderTextColor="#71809b" style={styles.field}/>
          <TouchableOpacity style={styles.primary} onPress={()=>{if(noteDraft.trim()){setNotes(p=>[...p,{text:noteDraft.trim(),done:false}]);setNoteDraft("");}}}><Text style={styles.primaryText}>ADD NOTE</Text></TouchableOpacity>
          {notes.map((n,i)=><View key={i} style={styles.item}><TouchableOpacity onPress={()=>setNotes(p=>p.map((x,j)=>j===i?{...x,done:!x.done}:x))}><Text style={styles.itemText}>{n.done?"✓ ":"○ "}{n.text}</Text></TouchableOpacity><TouchableOpacity onPress={()=>setNotes(p=>p.filter((_,j)=>j!==i))}><Text style={styles.delete}>DELETE</Text></TouchableOpacity></View>)}
          {!notes.length && <Text style={styles.empty}>Your notes will appear here.</Text>}
        </ScrollView>
      )}

      {tab === "Settings" && (
        <ScrollView style={styles.panel}>
          <Text style={styles.sectionTitle}>Settings</Text>
          <Text style={styles.label}>YOUR NAME</Text>
          <TextInput value={userName} onChangeText={v=>{setUserName(v);AsyncStorage.setItem(STORE.name,v);}} placeholder="What should I call you?" placeholderTextColor="#71809b" style={styles.field}/>
          <Text style={styles.label}>OLLAMA SERVER ADDRESS</Text>
          <TextInput value={endpoint} onChangeText={setEndpoint} autoCapitalize="none" placeholder="http://192.168.1.10:11434" placeholderTextColor="#71809b" style={styles.field}/>
          <TouchableOpacity style={styles.primary} onPress={()=>AsyncStorage.setItem(STORE.endpoint,endpoint.trim())}><Text style={styles.primaryText}>SAVE SETTINGS</Text></TouchableOpacity>
          <View style={styles.info}><Text style={styles.infoTitle}>Free AI setup</Text><Text style={styles.muted}>Install Ollama on a computer, run: ollama pull llama3.2 and ollama serve. Put your computer's local IP above. Your phone and computer must share Wi-Fi. Configure Ollama network access / CORS for your phone before connecting.</Text></View>
          <Text style={styles.version}>AYESHA AI • MVP 0.1.0</Text>
        </ScrollView>
      )}
      <Text style={styles.footer}>MADE WITH LOVE  •  AYESHA AI</Text>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:{flex:1,backgroundColor:"#080d19",paddingTop:Platform.OS==="android"?24:0},
  header:{paddingHorizontal:22,paddingTop:12,paddingBottom:8,flexDirection:"row",justifyContent:"space-between",alignItems:"center"},
  brand:{fontSize:25,fontWeight:"900",letterSpacing:3,color:"#f3f6ff"},brandAccent:{color:"#70d9ff"},
  subtitle:{fontSize:8,letterSpacing:2,color:"#7887a4",marginTop:3},
  status:{flexDirection:"row",alignItems:"center",gap:6,borderWidth:1,borderColor:"#25445a",paddingHorizontal:10,paddingVertical:6,borderRadius:20},
  dot:{width:6,height:6,borderRadius:4,backgroundColor:"#55e6b0"},statusText:{fontSize:9,color:"#9cebd2",letterSpacing:1},
  hero:{alignItems:"center",paddingVertical:17},
  orbOuter:{width:100,height:100,borderRadius:60,borderWidth:1,borderColor:"#28607c",alignItems:"center",justifyContent:"center",backgroundColor:"#0d1b30"},
  orbInner:{width:75,height:75,borderRadius:45,backgroundColor:"#153957",alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:"#69c8f4"},
  orb:{fontSize:38,color:"#b7edff"},heroTitle:{color:"#f3f6ff",fontSize:23,fontWeight:"700",marginTop:10},
  heroSub:{color:"#8290aa",fontSize:12,marginTop:4},
  tabs:{flexDirection:"row",marginHorizontal:16,backgroundColor:"#101a2b",borderRadius:12,padding:4,marginBottom:8},
  tab:{flex:1,paddingVertical:10,alignItems:"center",borderRadius:9},activeTab:{backgroundColor:"#1b3b56"},tabText:{color:"#8190a9",fontSize:11},activeTabText:{color:"#aeeaff",fontWeight:"700"},
  chat:{flex:1,paddingHorizontal:16},bubble:{padding:13,borderRadius:14,marginVertical:6,maxWidth:"92%"},
  aiBubble:{alignSelf:"flex-start",backgroundColor:"#121f33",borderWidth:1,borderColor:"#203b57"},userBubble:{alignSelf:"flex-end",backgroundColor:"#173d56"},
  role:{fontSize:9,letterSpacing:1.5,color:"#7bd8ff",marginBottom:6,fontWeight:"800"},message:{fontSize:14,lineHeight:21,color:"#e7efff"},
  speak:{fontSize:9,color:"#7bd8ff",marginTop:9,letterSpacing:1},thinking:{color:"#7bd8ff",padding:10,fontSize:12},
  composer:{flexDirection:"row",alignItems:"center",padding:10,gap:8,borderTopWidth:1,borderColor:"#1b2940"},
  mic:{width:42,height:42,borderRadius:14,backgroundColor:"#14263b",alignItems:"center",justifyContent:"center"},micActive:{backgroundColor:"#5c2740"},micText:{fontSize:18,color:"#aeeaff"},
  input:{flex:1,minHeight:42,maxHeight:100,backgroundColor:"#111d30",borderRadius:13,paddingHorizontal:13,paddingVertical:10,color:"#fff",fontSize:14},
  send:{width:42,height:42,borderRadius:14,backgroundColor:"#65c9f2",alignItems:"center",justifyContent:"center"},sendText:{fontSize:24,color:"#071321",fontWeight:"800"},
  panel:{flex:1,paddingHorizontal:18,paddingTop:15},sectionTitle:{fontSize:21,fontWeight:"800",color:"#f1f6ff",marginBottom:7},muted:{color:"#8795ad",fontSize:12,lineHeight:19,marginBottom:13},
  field:{backgroundColor:"#111d30",borderWidth:1,borderColor:"#263b55",borderRadius:12,padding:13,color:"#fff",marginBottom:12,fontSize:13},
  primary:{backgroundColor:"#5fc7ed",padding:14,borderRadius:12,alignItems:"center",marginBottom:15},primaryText:{color:"#071321",fontWeight:"900",fontSize:11,letterSpacing:1},
  item:{backgroundColor:"#111d30",borderRadius:12,padding:13,marginBottom:8,flexDirection:"row",justifyContent:"space-between",alignItems:"center",gap:10},
  itemText:{color:"#e5efff",fontSize:13,flex:1},delete:{color:"#ff8b9b",fontSize:9,fontWeight:"800",letterSpacing:1},empty:{color:"#71809b",paddingVertical:20,textAlign:"center"},
  clear:{color:"#ff8b9b",fontSize:10,letterSpacing:1,textAlign:"center",padding:18},
  label:{fontSize:9,color:"#79cfee",letterSpacing:1.5,marginBottom:7,marginTop:8,fontWeight:"800"},
  info:{backgroundColor:"#111d30",borderRadius:12,padding:14,marginTop:8},infoTitle:{color:"#aeeaff",fontWeight:"800",marginBottom:7},
  version:{color:"#53637c",textAlign:"center",fontSize:10,marginTop:22},footer:{textAlign:"center",color:"#44536c",fontSize:8,letterSpacing:2,paddingVertical:8}
});