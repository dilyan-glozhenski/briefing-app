"use client";

import { Button, Card, Spinner, TextArea } from "@/components/ui";

export default function Home() {

  function onBtnClick() {  console.log("Button clicked!"); } 

  return (

    <Card>
      <Button variant="primary" text="Click Me" cta={onBtnClick} />
      <TextArea placeholder="Enter text here..." />
      <Button variant="secondary" text="Submit" cta={onBtnClick} />
      <Spinner />
    </Card>
  
  );
}
